import mongoose from "mongoose";
import Contact from "./contact.model.js";
import Account from "../accounts/account.model.js";
import User from "../../models/user.model.js";
import ApiError from "../../utils/ApiError.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Get contacts visible to the current user
const getContactAccessFilter = async (currentUser) => {
  if (currentUser.role === "admin") {
    return {};
  }

  if (currentUser.role === "employee") {
    return { owner: currentUser._id };
  }

  if (currentUser.role === "manager") {
    const teamMembers = await User.find({
      manager: currentUser._id,
      role: "employee",
    }).select("_id");

    const teamIds = teamMembers.map((member) => member._id);

    return {
      owner: { $in: [...teamIds, currentUser._id] },
    };
  }

  throw new ApiError(403, "You do not have permission to access contacts");
};

// Validate contact owner
const validateContactOwner = async (ownerId, currentUser) => {
  if (!mongoose.Types.ObjectId.isValid(ownerId)) {
    throw new ApiError(400, "Invalid contact owner ID");
  }

  const owner = await User.findById(ownerId);

  if (!owner || !owner.isActive) {
    throw new ApiError(400, "Invalid or inactive contact owner");
  }

  if (
    currentUser.role === "manager" &&
    String(owner._id) !== String(currentUser._id) &&
    (owner.role !== "employee" ||
      String(owner.manager) !== String(currentUser._id))
  ) {
    throw new ApiError(
      403,
      "You can only assign contacts to yourself or your team",
    );
  }

  return owner._id;
};

// Validate linked account access
const validateContactAccount = async (accountId, currentUser) => {
  if (!mongoose.Types.ObjectId.isValid(accountId)) {
    throw new ApiError(400, "Invalid account ID");
  }

  const accountAccessFilter =
    currentUser.role === "admin"
      ? {}
      : currentUser.role === "employee"
        ? { owner: currentUser._id }
        : currentUser.role === "manager"
          ? await getAccountAccessFilterForManager(currentUser)
          : null;

  if (accountAccessFilter === null) {
    throw new ApiError(403, "You do not have permission to link this account");
  }

  const account = await Account.findOne({
    $and: [{ _id: accountId }, accountAccessFilter],
  });

  if (!account) {
    throw new ApiError(403, "You cannot link a contact to this account");
  }

  return account._id;
};

// Get manager's account access filter
const getAccountAccessFilterForManager = async (currentUser) => {
  const teamMembers = await User.find({
    manager: currentUser._id,
    role: "employee",
  }).select("_id");

  const teamIds = teamMembers.map((member) => member._id);

  return {
    owner: { $in: [...teamIds, currentUser._id] },
  };
};

// Create Contact
export const createContact = async (contactData, currentUser) => {
  let ownerId = contactData.owner || currentUser._id;

  if (contactData.owner) {
    ownerId = await validateContactOwner(contactData.owner, currentUser);
  }

  let accountId = contactData.account;

  if (accountId) {
    accountId = await validateContactAccount(accountId, currentUser);
  }

  return await Contact.create({
    ...contactData,
    owner: ownerId,
    account: accountId,
  });
};

// Get All Contacts
export const getAllContacts = async (currentUser, query = {}) => {
  const accessFilter = await getContactAccessFilter(currentUser);
  const conditions = [accessFilter];

  if (query.search?.trim()) {
    const searchRegex = new RegExp(escapeRegex(query.search.trim()), "i");

    conditions.push({
      $or: [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
        { jobTitle: searchRegex },
      ],
    });
  }

  if (query.account) {
    if (!mongoose.Types.ObjectId.isValid(query.account)) {
      throw new ApiError(400, "Invalid account ID");
    }

    conditions.push({
      account: new mongoose.Types.ObjectId(query.account),
    });
  }

  if (query.owner) {
    if (!mongoose.Types.ObjectId.isValid(query.owner)) {
      throw new ApiError(400, "Invalid owner ID");
    }

    conditions.push({
      owner: new mongoose.Types.ObjectId(query.owner),
    });
  }

  const filter = { $and: conditions };

  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const allowedSortFields = ["createdAt", "firstName", "lastName", "jobTitle"];
  const sortBy = allowedSortFields.includes(query.sortBy)
    ? query.sortBy
    : "createdAt";

  const sortOrder = query.order === "asc" ? 1 : -1;
  const sort = { [sortBy]: sortOrder };

  const [contacts, totalContacts] = await Promise.all([
    Contact.find(filter)
      .populate("account", "name industry")
      .populate("owner", "name email")
      .sort(sort)
      .skip(skip)
      .limit(limit),

    Contact.countDocuments(filter),
  ]);

  return {
    contacts,
    pagination: {
      currentPage: page,
      limit,
      totalContacts,
      totalPages: Math.ceil(totalContacts / limit),
      hasNextPage: page * limit < totalContacts,
      hasPrevPage: page > 1,
    },
  };
};

// Get Contact By ID
export const getContactById = async (contactId, currentUser) => {
  const accessFilter = await getContactAccessFilter(currentUser);

  const contact = await Contact.findOne({
    $and: [{ _id: contactId }, accessFilter],
  })
    .populate("account", "name industry")
    .populate("owner", "name email");

  if (!contact) {
    throw new ApiError(404, "Contact not found");
  }

  return contact;
};

// Update Contact
export const updateContact = async (contactId, updates, currentUser) => {
  const accessFilter = await getContactAccessFilter(currentUser);

  const contact = await Contact.findOne({
    $and: [{ _id: contactId }, accessFilter],
  });

  if (!contact) {
    throw new ApiError(404, "Contact not found");
  }

  if (updates.owner !== undefined) {
    if (updates.owner === null) {
      if (currentUser.role !== "admin") {
        throw new ApiError(403, "Only admins can unassign a contact owner");
      }
    } else {
      updates.owner = await validateContactOwner(updates.owner, currentUser);
    }
  }

  if (updates.account !== undefined) {
    if (updates.account === null) {
      updates.account = null;
    } else {
      updates.account = await validateContactAccount(
        updates.account,
        currentUser,
      );
    }
  }

  Object.assign(contact, updates);
  await contact.save();

  return await contact
    .populate("account", "name industry")
    .then((document) => document.populate("owner", "name email"));
};

// Delete Contact
export const deleteContact = async (contactId, currentUser) => {
  if (currentUser.role !== "admin") {
    throw new ApiError(403, "Only admins can delete contacts");
  }

  const contact = await Contact.findByIdAndDelete(contactId);

  if (!contact) {
    throw new ApiError(404, "Contact not found");
  }

  return contact;
};

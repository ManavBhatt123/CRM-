import mongoose from "mongoose";
import Deal from "./deal.model.js";
import Account from "../accounts/account.model.js";
import Contact from "../contacts/contact.model.js";
import User from "../../models/user.model.js";
import ApiError from "../../utils/ApiError.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Get deals visible to the current user
const getDealAccessFilter = async (currentUser) => {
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

  throw new ApiError(403, "You do not have permission to access deals");
};

// Validate deal owner
const validateDealOwner = async (ownerId, currentUser) => {
  if (!mongoose.Types.ObjectId.isValid(ownerId)) {
    throw new ApiError(400, "Invalid deal owner ID");
  }

  const owner = await User.findById(ownerId);

  if (!owner || !owner.isActive) {
    throw new ApiError(400, "Invalid or inactive deal owner");
  }

  if (
    currentUser.role === "manager" &&
    String(owner._id) !== String(currentUser._id) &&
    (owner.role !== "employee" ||
      String(owner.manager) !== String(currentUser._id))
  ) {
    throw new ApiError(
      403,
      "You can only assign deals to yourself or your team",
    );
  }

  return owner._id;
};

// Validate linked account access
const validateDealAccount = async (accountId, currentUser) => {
  if (!mongoose.Types.ObjectId.isValid(accountId)) {
    throw new ApiError(400, "Invalid account ID");
  }

  let accessFilter = {};

  if (currentUser.role === "employee") {
    accessFilter = { owner: currentUser._id };
  } else if (currentUser.role === "manager") {
    const teamMembers = await User.find({
      manager: currentUser._id,
      role: "employee",
    }).select("_id");

    const teamIds = teamMembers.map((member) => member._id);

    accessFilter = {
      owner: { $in: [...teamIds, currentUser._id] },
    };
  } else if (currentUser.role !== "admin") {
    throw new ApiError(403, "You cannot access this account");
  }

  const account = await Account.findOne({
    _id: accountId,
    ...accessFilter,
  });

  if (!account) {
    throw new ApiError(403, "You cannot link this account to the deal");
  }

  return account._id;
};

// Validate linked contact access
const validateDealContact = async (contactId, currentUser) => {
  if (!mongoose.Types.ObjectId.isValid(contactId)) {
    throw new ApiError(400, "Invalid contact ID");
  }

  let accessFilter = {};

  if (currentUser.role === "employee") {
    accessFilter = { owner: currentUser._id };
  } else if (currentUser.role === "manager") {
    const teamMembers = await User.find({
      manager: currentUser._id,
      role: "employee",
    }).select("_id");

    const teamIds = teamMembers.map((member) => member._id);

    accessFilter = {
      owner: { $in: [...teamIds, currentUser._id] },
    };
  } else if (currentUser.role !== "admin") {
    throw new ApiError(403, "You cannot access this contact");
  }

  const contact = await Contact.findOne({
    _id: contactId,
    ...accessFilter,
  });

  if (!contact) {
    throw new ApiError(403, "You cannot link this contact to the deal");
  }

  return contact;
};

// Validate account-contact relationship
const validateDealRelationship = async (accountId, contactId, currentUser) => {
  let account = null;
  let contact = null;

  if (accountId) {
    account = await validateDealAccount(accountId, currentUser);
  }

  if (contactId) {
    contact = await validateDealContact(contactId, currentUser);
  }

  if (
    account &&
    contact?.account &&
    String(contact.account) !== String(account)
  ) {
    throw new ApiError(
      400,
      "The selected contact does not belong to the selected account",
    );
  }
};

// Create Deal
export const createDeal = async (dealData, currentUser) => {
  const data = { ...dealData };

  const ownerId = data.owner || currentUser._id;
  data.owner = await validateDealOwner(ownerId, currentUser);

  await validateDealRelationship(data.account, data.contact, currentUser);

  return await Deal.create(data);
};

// Get All Deals
export const getAllDeals = async (currentUser, query = {}) => {
  const accessFilter = await getDealAccessFilter(currentUser);
  const conditions = [accessFilter];

  if (query.search?.trim()) {
    const searchRegex = new RegExp(escapeRegex(query.search.trim()), "i");

    conditions.push({
      $or: [{ title: searchRegex }, { description: searchRegex }],
    });
  }

  if (query.stage) {
    conditions.push({ stage: query.stage });
  }

  if (query.account) {
    if (!mongoose.Types.ObjectId.isValid(query.account)) {
      throw new ApiError(400, "Invalid account ID");
    }

    conditions.push({
      account: new mongoose.Types.ObjectId(query.account),
    });
  }

  if (query.contact) {
    if (!mongoose.Types.ObjectId.isValid(query.contact)) {
      throw new ApiError(400, "Invalid contact ID");
    }

    conditions.push({
      contact: new mongoose.Types.ObjectId(query.contact),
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

  const allowedSortFields = [
    "createdAt",
    "title",
    "value",
    "expectedCloseDate",
  ];

  const sortBy = allowedSortFields.includes(query.sortBy)
    ? query.sortBy
    : "createdAt";

  const sortOrder = query.order === "asc" ? 1 : -1;
  const sort = { [sortBy]: sortOrder };

  const [deals, totalDeals] = await Promise.all([
    Deal.find(filter)
      .populate("account", "name industry")
      .populate("contact", "firstName lastName email")
      .populate("owner", "name email")
      .sort(sort)
      .skip(skip)
      .limit(limit),

    Deal.countDocuments(filter),
  ]);

  return {
    deals,
    pagination: {
      currentPage: page,
      limit,
      totalDeals,
      totalPages: Math.ceil(totalDeals / limit),
      hasNextPage: page * limit < totalDeals,
      hasPrevPage: page > 1,
    },
  };
};

// Get Deal By ID
export const getDealById = async (dealId, currentUser) => {
  const accessFilter = await getDealAccessFilter(currentUser);

  const deal = await Deal.findOne({
    $and: [{ _id: dealId }, accessFilter],
  })
    .populate("account", "name industry")
    .populate("contact", "firstName lastName email")
    .populate("owner", "name email");

  if (!deal) {
    throw new ApiError(404, "Deal not found");
  }

  return deal;
};

// Update Deal
export const updateDeal = async (dealId, updates, currentUser) => {
  const accessFilter = await getDealAccessFilter(currentUser);

  const deal = await Deal.findOne({
    $and: [{ _id: dealId }, accessFilter],
  });

  if (!deal) {
    throw new ApiError(404, "Deal not found");
  }

  const data = { ...updates };

  if (data.owner !== undefined) {
    if (data.owner === null) {
      if (currentUser.role !== "admin") {
        throw new ApiError(403, "Only admins can unassign a deal owner");
      }
    } else {
      data.owner = await validateDealOwner(data.owner, currentUser);
    }
  }

  const accountId = data.account !== undefined ? data.account : deal.account;

  const contactId = data.contact !== undefined ? data.contact : deal.contact;

  await validateDealRelationship(accountId, contactId, currentUser);

  Object.assign(deal, data);
  await deal.save();

  await deal.populate("account", "name industry");
  await deal.populate("contact", "firstName lastName email");
  await deal.populate("owner", "name email");

  return deal;
};

// Delete Deal
export const deleteDeal = async (dealId, currentUser) => {
  if (currentUser.role !== "admin") {
    throw new ApiError(403, "Only admins can delete deals");
  }

  const deal = await Deal.findByIdAndDelete(dealId);

  if (!deal) {
    throw new ApiError(404, "Deal not found");
  }

  return deal;
};

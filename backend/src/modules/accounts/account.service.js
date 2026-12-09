import mongoose from "mongoose";
import Account from "./account.model.js";
import Contact from "../contacts/contact.model.js";
import Deal from "../deals/deal.model.js";
import Task from "../tasks/task.model.js";
import Activity from "../activities/activity.model.js";
import User from "../../models/user.model.js";
import ApiError from "../../utils/ApiError.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Get manager's team IDs
const getManagerTeamIds = async (managerId) => {
  const teamMembers = await User.find({
    manager: managerId,
    role: "employee",
  }).select("_id");

  return teamMembers.map((member) => member._id);
};

// Get accounts visible to the current user
const getAccountAccessFilter = async (currentUser) => {
  if (currentUser.role === "admin") {
    return {};
  }

  if (currentUser.role === "employee") {
    return { owner: currentUser._id };
  }

  if (currentUser.role === "manager") {
    const teamIds = await getManagerTeamIds(currentUser._id);

    return {
      owner: { $in: [...teamIds, currentUser._id] },
    };
  }

  throw new ApiError(403, "You do not have permission to access accounts");
};

// Validate account owner assignment
const validateAccountOwner = async (ownerId, currentUser) => {
  if (!mongoose.Types.ObjectId.isValid(ownerId)) {
    throw new ApiError(400, "Invalid account owner ID");
  }

  const owner = await User.findById(ownerId);

  if (!owner || !owner.isActive) {
    throw new ApiError(400, "Invalid or inactive account owner");
  }

  if (
    currentUser.role === "employee" &&
    String(owner._id) !== String(currentUser._id)
  ) {
    throw new ApiError(403, "Employees can only assign accounts to themselves");
  }

  if (
    currentUser.role === "manager" &&
    String(owner._id) !== String(currentUser._id) &&
    (owner.role !== "employee" ||
      String(owner.manager) !== String(currentUser._id))
  ) {
    throw new ApiError(
      403,
      "You can only assign accounts to yourself or your team",
    );
  }

  if (!["admin", "manager", "employee"].includes(currentUser.role)) {
    throw new ApiError(403, "You cannot assign account owners");
  }

  return owner._id;
};

// Create Account
export const createAccount = async (accountData, currentUser) => {
  const data = { ...accountData };

  const ownerId = data.owner || currentUser._id;
  data.owner = await validateAccountOwner(ownerId, currentUser);

  return await Account.create(data);
};

// Get All Accounts with search, filtering, sorting and pagination
export const getAllAccounts = async (currentUser, query = {}) => {
  const accessFilter = await getAccountAccessFilter(currentUser);
  const conditions = [accessFilter];

  if (query.search?.trim()) {
    const searchRegex = new RegExp(escapeRegex(query.search.trim()), "i");

    conditions.push({
      $or: [
        { name: searchRegex },
        { industry: searchRegex },
        { email: searchRegex },
        { website: searchRegex },
        { phone: searchRegex },
      ],
    });
  }

  if (query.industry) {
    conditions.push({ industry: query.industry });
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

  const allowedSortFields = ["createdAt", "name", "industry"];
  const sortBy = allowedSortFields.includes(query.sortBy)
    ? query.sortBy
    : "createdAt";

  const sortOrder = query.order === "asc" ? 1 : -1;
  const sort = { [sortBy]: sortOrder };

  const [accounts, totalAccounts] = await Promise.all([
    Account.find(filter)
      .populate("owner", "name email")
      .sort(sort)
      .skip(skip)
      .limit(limit),

    Account.countDocuments(filter),
  ]);

  return {
    accounts,
    pagination: {
      currentPage: page,
      limit,
      totalAccounts,
      totalPages: Math.ceil(totalAccounts / limit),
      hasNextPage: page * limit < totalAccounts,
      hasPrevPage: page > 1,
    },
  };
};

// Get Account By ID
export const getAccountById = async (accountId, currentUser) => {
  const accessFilter = await getAccountAccessFilter(currentUser);

  const account = await Account.findOne({
    $and: [{ _id: accountId }, accessFilter],
  }).populate("owner", "name email");

  if (!account) {
    throw new ApiError(404, "Account not found");
  }

  return account;
};

// Update Account
export const updateAccount = async (accountId, updates, currentUser) => {
  const accessFilter = await getAccountAccessFilter(currentUser);

  const account = await Account.findOne({
    $and: [{ _id: accountId }, accessFilter],
  });

  if (!account) {
    throw new ApiError(404, "Account not found");
  }

  const data = { ...updates };

  if (data.owner !== undefined) {
    if (data.owner === null) {
      if (currentUser.role !== "admin") {
        throw new ApiError(403, "Only admins can unassign an account owner");
      }
    } else {
      data.owner = await validateAccountOwner(data.owner, currentUser);
    }
  }

  Object.assign(account, data);
  await account.save();

  return await account.populate("owner", "name email");
};

// Delete Account
export const deleteAccount = async (accountId, currentUser) => {
  if (currentUser.role !== "admin") {
    throw new ApiError(403, "Only admins can delete accounts");
  }

  if (!mongoose.Types.ObjectId.isValid(accountId)) {
    throw new ApiError(400, "Invalid account ID");
  }

  const account = await Account.findById(accountId);

  if (!account) {
    throw new ApiError(404, "Account not found");
  }

  const relatedRecords = await Promise.all([
    Contact.countDocuments({ account: accountId }),
    Deal.countDocuments({ account: accountId }),
    Task.countDocuments({
      relatedTo: "account",
      relatedId: accountId,
    }),
    Activity.countDocuments({
      relatedTo: "account",
      relatedId: accountId,
    }),
  ]);

  const hasRelatedRecords = relatedRecords.some((count) => count > 0);

  if (hasRelatedRecords) {
    throw new ApiError(
      409,
      "Cannot delete this account because it has linked contacts, deals, tasks, or activities. Remove or reassign those records first.",
    );
  }

  await Account.findByIdAndDelete(accountId);

  return account;
};

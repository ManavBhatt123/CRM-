import mongoose from "mongoose";
import Account from "./account.model.js";
import User from "../../models/user.model.js";
import ApiError from "../../utils/ApiError.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Get accounts visible to the current user
const getAccountAccessFilter = async (currentUser) => {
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

  return owner._id;
};

// Create Account
export const createAccount = async (accountData, currentUser) => {
  let ownerId = accountData.owner || currentUser._id;

  if (accountData.owner) {
    ownerId = await validateAccountOwner(accountData.owner, currentUser);
  }

  return await Account.create({
    ...accountData,
    owner: ownerId,
  });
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

  if (updates.owner !== undefined) {
    if (updates.owner === null) {
      if (currentUser.role !== "admin") {
        throw new ApiError(403, "Only admins can unassign an account owner");
      }
    } else {
      updates.owner = await validateAccountOwner(updates.owner, currentUser);
    }
  }

  Object.assign(account, updates);
  await account.save();

  return await account.populate("owner", "name email");
};

// Delete Account
export const deleteAccount = async (accountId, currentUser) => {
  if (currentUser.role !== "admin") {
    throw new ApiError(403, "Only admins can delete accounts");
  }

  const account = await Account.findByIdAndDelete(accountId);

  if (!account) {
    throw new ApiError(404, "Account not found");
  }

  return account;
};

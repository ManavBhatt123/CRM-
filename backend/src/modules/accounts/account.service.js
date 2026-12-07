import Account from "./account.model.js";
import ApiError from "../../utils/ApiError.js";

export const createAccount = async (accountData) => {
  const account = await Account.create(accountData);
  return account;
};

export const getAllAccounts = async () => {
  return await Account.find()
    .populate("owner", "name email")
    .sort({ createdAt: -1 });
};

export const getAccountById = async (accountId) => {
  const account = await Account.findById(accountId).populate(
    "owner",
    "name email",
  );

  if (!account) {
    throw new ApiError(404, "Account not found");
  }

  return account;
};

export const updateAccount = async (accountId, updates) => {
  const account = await Account.findByIdAndUpdate(accountId, updates, {
    new: true,
    runValidators: true,
  }).populate("owner", "name email");

  if (!account) {
    throw new ApiError(404, "Account not found");
  }

  return account;
};

export const deleteAccount = async (accountId) => {
  const account = await Account.findByIdAndDelete(accountId);

  if (!account) {
    throw new ApiError(404, "Account not found");
  }

  return account;
};

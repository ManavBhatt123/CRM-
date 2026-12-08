import asyncHandler from "../../utils/asyncHandler.js";

import {
  createAccount,
  getAllAccounts,
  getAccountById,
  updateAccount,
  deleteAccount,
} from "./account.service.js";

// Create Account
export const createAccountController = asyncHandler(async (req, res) => {
  const account = await createAccount(req.body, req.user);

  return res.status(201).json({
    success: true,
    message: "Account created successfully",
    data: { account },
  });
});

// Get All Accounts
export const getAllAccountsController = asyncHandler(async (req, res) => {
  const result = await getAllAccounts(req.user, req.query);

  return res.status(200).json({
    success: true,
    data: {
      accounts: result.accounts,
      pagination: result.pagination,
    },
  });
});

// Get Account By ID
export const getAccountByIdController = asyncHandler(async (req, res) => {
  const account = await getAccountById(req.params.id, req.user);

  return res.status(200).json({
    success: true,
    data: { account },
  });
});

// Update Account
export const updateAccountController = asyncHandler(async (req, res) => {
  const account = await updateAccount(req.params.id, req.body, req.user);

  return res.status(200).json({
    success: true,
    message: "Account updated successfully",
    data: { account },
  });
});

// Delete Account
export const deleteAccountController = asyncHandler(async (req, res) => {
  await deleteAccount(req.params.id, req.user);

  return res.status(200).json({
    success: true,
    message: "Account deleted successfully",
  });
});

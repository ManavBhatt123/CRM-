import asyncHandler from "../../utils/asyncHandler.js";

import {
  createAccount,
  getAllAccounts,
  getAccountById,
  updateAccount,
  deleteAccount,
} from "./account.service.js";

export const createAccountController = asyncHandler(async (req, res) => {
  const account = await createAccount(req.body);

  return res.status(201).json({
    success: true,
    message: "Account created successfully",
    data: { account },
  });
});

export const getAllAccountsController = asyncHandler(async (req, res) => {
  const accounts = await getAllAccounts();

  return res.status(200).json({
    success: true,
    data: { accounts },
  });
});

export const getAccountByIdController = asyncHandler(async (req, res) => {
  const account = await getAccountById(req.params.id);

  return res.status(200).json({
    success: true,
    data: { account },
  });
});

export const updateAccountController = asyncHandler(async (req, res) => {
  const account = await updateAccount(req.params.id, req.body);

  return res.status(200).json({
    success: true,
    message: "Account updated successfully",
    data: { account },
  });
});

export const deleteAccountController = asyncHandler(async (req, res) => {
  await deleteAccount(req.params.id);

  return res.status(200).json({
    success: true,
    message: "Account deleted successfully",
  });
});

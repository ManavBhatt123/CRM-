import {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  updateUserStatus,
  getTeamMembers,
} from "./user.service.js";

import asyncHandler from "../../utils/asyncHandler.js";

// Create user
export const createUserController = asyncHandler(async (req, res) => {
  const user = await createUser(req.body);

  return res.status(201).json({
    success: true,
    message: "User created successfully",
    data: { user },
  });
});

// Get all users
export const getAllUsersController = asyncHandler(async (req, res) => {
  const users = await getAllUsers();

  return res.status(200).json({
    success: true,
    data: { users },
  });
});

// Get user by ID
export const getUserByIdController = asyncHandler(async (req, res) => {
  const user = await getUserById(req.params.id);

  return res.status(200).json({
    success: true,
    data: { user },
  });
});

// Update user
export const updateUserController = asyncHandler(async (req, res) => {
  const user = await updateUser(req.params.id, req.body);

  return res.status(200).json({
    success: true,
    message: "User updated successfully",
    data: { user },
  });
});

// Update user account status
export const updateUserStatusController = asyncHandler(async (req, res) => {
  const user = await updateUserStatus(req.params.id, req.body.isActive);

  return res.status(200).json({
    success: true,
    message: "User status updated successfully",
    data: { user },
  });
});

export const getTeamMembersController = asyncHandler(async (req, res) => {
  const employees = await getTeamMembers(req.user._id);

  return res.status(200).json({
    success: true,
    data: { employees },
  });
});
import { registerUser, loginUser } from "./auth.service.js";

import asyncHandler from "../../utils/asyncHandler.js";

// Register
export const register = asyncHandler(async (req, res) => {
  const result = await registerUser(req.body);

  return res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: result,
  });
});

// Login
export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body);

  return res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
});

// Get current user
export const getMe = asyncHandler(async (req, res) => {
  return res.status(200).json({
    success: true,
    data: {
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      },
    },
  });
});

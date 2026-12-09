import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../../models/user.model.js";
import ApiError from "../../utils/ApiError.js";

const validRoles = ["admin", "manager", "employee"];

const validateUserId = (userId) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid user ID");
  }
};

// Validate manager assignment
const validateManager = async (managerId, userId = null) => {
  if (!mongoose.Types.ObjectId.isValid(managerId)) {
    throw new ApiError(400, "Invalid manager ID");
  }

  if (userId && String(managerId) === String(userId)) {
    throw new ApiError(400, "A user cannot be their own manager");
  }

  const manager = await User.findById(managerId);

  if (!manager || manager.role !== "manager" || !manager.isActive) {
    throw new ApiError(400, "Invalid or inactive manager");
  }

  return manager._id;
};

// Return safe user data
const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  manager: user.manager,
  isActive: user.isActive,
});

// Create a new user
export const createUser = async ({
  name,
  email,
  password,
  role = "employee",
  manager,
}) => {
  if (!validRoles.includes(role)) {
    throw new ApiError(400, "Invalid user role");
  }

  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    throw new ApiError(409, "User with this email already exists");
  }

  let managerId = null;

  if (manager) {
    if (role !== "employee") {
      throw new ApiError(400, "Only employees can have a manager");
    }

    managerId = await validateManager(manager);
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  try {
    const user = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      role,
      manager: managerId,
    });

    return formatUser(user);
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, "User with this email already exists");
    }

    throw error;
  }
};

// Get all users
export const getAllUsers = async () => {
  return await User.find()
    .select("-password")
    .populate("manager", "name email")
    .sort({ createdAt: -1 });
};

// Get user by ID
export const getUserById = async (userId) => {
  validateUserId(userId);

  const user = await User.findById(userId)
    .select("-password")
    .populate("manager", "name email");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return user;
};

// Update user details
export const updateUser = async (userId, updates) => {
  validateUserId(userId);

  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const { name, role, manager } = updates;

  const nextRole = role ?? user.role;

  if (!validRoles.includes(nextRole)) {
    throw new ApiError(400, "Invalid user role");
  }

  // A manager cannot be demoted while employees report to them.
  if (role !== undefined && role !== "manager" && user.role === "manager") {
    const hasReports = await User.exists({
      manager: user._id,
      role: "employee",
    });

    if (hasReports) {
      throw new ApiError(
        409,
        "Reassign this manager's employees before changing their role",
      );
    }
  }

  if (name !== undefined) {
    user.name = name;
  }

  if (role !== undefined) {
    user.role = role;

    // Managers and admins cannot have a manager.
    if (role !== "employee") {
      user.manager = null;
    }
  }

  if (manager !== undefined) {
    if (nextRole !== "employee" && manager) {
      throw new ApiError(400, "Only employees can have a manager");
    }

    if (!manager) {
      user.manager = null;
    } else {
      user.manager = await validateManager(manager, user._id);
    }
  }

  await user.save();

  return formatUser(user);
};

// Activate or deactivate a user
export const updateUserStatus = async (userId, isActive) => {
  validateUserId(userId);

  if (typeof isActive !== "boolean") {
    throw new ApiError(400, "isActive must be a boolean");
  }

  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  // Prevent deactivating the last active admin.
  if (!isActive && user.role === "admin" && user.isActive) {
    const activeAdminCount = await User.countDocuments({
      role: "admin",
      isActive: true,
    });

    if (activeAdminCount <= 1) {
      throw new ApiError(409, "Cannot deactivate the last active admin");
    }
  }

  // Prevent deactivating a manager with active direct reports.
  if (!isActive && user.role === "manager" && user.isActive) {
    const hasActiveReports = await User.exists({
      manager: user._id,
      role: "employee",
      isActive: true,
    });

    if (hasActiveReports) {
      throw new ApiError(
        409,
        "Reassign active team members before deactivating this manager",
      );
    }
  }

  user.isActive = isActive;

  await user.save();

  return formatUser(user);
};

// Get employees assigned to a manager
export const getTeamMembers = async (managerId) => {
  validateUserId(managerId);

  const manager = await User.findById(managerId);

  if (!manager || manager.role !== "manager") {
    throw new ApiError(404, "Manager not found");
  }

  return await User.find({
    manager: managerId,
    role: "employee",
  })
    .select("-password")
    .sort({ createdAt: -1 });
};

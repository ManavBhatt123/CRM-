import bcrypt from "bcryptjs";
import User from "../../models/user.model.js";
import ApiError from "../../utils/ApiError.js";

// Create a new user
export const createUser = async ({ name, email, password, role, manager }) => {
  // Check if email already exists
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new ApiError(409, "User with this email already exists");
  }

  // Validate manager if provided
  if (manager) {
    const managerUser = await User.findById(manager);

    if (!managerUser || managerUser.role !== "manager") {
      throw new ApiError(400, "Invalid manager ID");
    }
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 12);

  // Create user
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    role,
    manager: manager || null,
  });

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    manager: user.manager,
    isActive: user.isActive,
  };
};

// Get all users
export const getAllUsers = async () => {
  const users = await User.find()
    .select("-password")
    .populate("manager", "name email")
    .sort({ createdAt: -1 });

  return users;
};

// Get user by ID
export const getUserById = async (userId) => {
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
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const { name, role, manager } = updates;

  if (name !== undefined) {
    user.name = name;
  }

  if (role !== undefined) {
    user.role = role;
  }

  if (manager !== undefined) {
    if (!manager) {
      user.manager = null;
    } else {
      const managerUser = await User.findById(manager);

      if (!managerUser || managerUser.role !== "manager") {
        throw new ApiError(400, "Invalid manager ID");
      }

      user.manager = manager;
    }
  }

  await user.save();

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    manager: user.manager,
    isActive: user.isActive,
  };
};

// Activate or deactivate a user
export const updateUserStatus = async (userId, isActive) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  user.isActive = isActive;

  await user.save();

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  };
};

// Get employees assigned to a manager
export const getTeamMembers = async (managerId) => {
  const employees = await User.find({
    manager: managerId,
    role: "employee",
  })
    .select("-password")
    .sort({ createdAt: -1 });

  return employees;
};

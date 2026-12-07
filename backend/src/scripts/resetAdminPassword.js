import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

import connectDB from "../config/db.js";
import User from "../models/user.model.js";

const resetAdminPassword = async () => {
  try {
    await connectDB();

    const admin = await User.findOne({
      email: process.env.ADMIN_EMAIL.toLowerCase(),
      role: "admin",
    });

    if (!admin) {
      throw new Error("Admin account not found");
    }

    const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);

    admin.password = hashedPassword;

    await admin.save();

    console.log("Admin password updated successfully!");
  } catch (error) {
    console.error("Password reset failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

resetAdminPassword();

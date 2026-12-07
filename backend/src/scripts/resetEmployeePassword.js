import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import connectDB from "../config/db.js";
import User from "../models/user.model.js";

// Set your new employee password here
const NEW_PASSWORD = process.env.NEW_EMPLOYEE_PASSWORD;
const EMPLOYEE_EMAIL = process.env.EMPLOYEE_EMAIL;

const resetEmployeePassword = async () => {
  try {
    await connectDB();

    const employee = await User.findOne({
      email: EMPLOYEE_EMAIL,
      role: "employee",
    }).select("+password");

    if (!employee) {
      throw new Error("Employee account not found");
    }

    employee.password = await bcrypt.hash(NEW_PASSWORD, 12);
    await employee.save();

    console.log("Employee password reset successfully.");
  } catch (error) {
    console.error("Password reset failed:", error.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

resetEmployeePassword();

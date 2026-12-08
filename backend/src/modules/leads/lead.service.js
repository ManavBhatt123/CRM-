import mongoose from "mongoose";
import Lead from "./lead.model.js";
import User from "../../models/user.model.js";
import ApiError from "../../utils/ApiError.js";

// Escape special regex characters in search input
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Create a new lead
export const createLead = async (leadData, currentUser) => {
  const { assignedTo, ...data } = leadData;

  let finalAssignee = assignedTo || null;

  if (currentUser.role === "employee") {
    if (assignedTo && String(assignedTo) !== String(currentUser._id)) {
      throw new ApiError(403, "You can only assign leads to yourself");
    }

    finalAssignee = currentUser._id;
  }

  if (currentUser.role === "manager" && !finalAssignee) {
    throw new ApiError(400, "Managers must assign leads to a team member");
  }

  if (finalAssignee) {
    const employee = await User.findById(finalAssignee);

    if (!employee || employee.role !== "employee" || !employee.isActive) {
      throw new ApiError(400, "Invalid or inactive employee");
    }

    if (
      currentUser.role === "manager" &&
      String(employee.manager) !== String(currentUser._id)
    ) {
      throw new ApiError(403, "You can only assign leads to your team");
    }
  }

  return await Lead.create({
    ...data,
    assignedTo: finalAssignee,
  });
};

// Get all leads with role-based access, search, filters and pagination
export const getAllLeads = async (currentUser, query = {}) => {
  const conditions = [];

  // Role-based access
  if (currentUser.role === "employee") {
    conditions.push({ assignedTo: currentUser._id });
  }

  if (currentUser.role === "manager") {
    const teamMembers = await User.find({
      manager: currentUser._id,
      role: "employee",
    }).select("_id");

    const teamIds = teamMembers.map((member) => member._id);

    conditions.push({
      assignedTo: { $in: [...teamIds, currentUser._id] },
    });
  }

  // Search
  if (query.search?.trim()) {
    const searchRegex = new RegExp(escapeRegex(query.search.trim()), "i");

    conditions.push({
      $or: [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
        { company: searchRegex },
      ],
    });
  }

  // Status filter
  if (query.status) {
    conditions.push({ status: query.status });
  }

  // Source filter
  if (query.source) {
    conditions.push({ source: query.source });
  }

  // Assigned employee filter
  if (query.assignedTo) {
    if (!mongoose.Types.ObjectId.isValid(query.assignedTo)) {
      throw new ApiError(400, "Invalid assignedTo ID");
    }

    conditions.push({
      assignedTo: new mongoose.Types.ObjectId(query.assignedTo),
    });
  }

  const filter = conditions.length ? { $and: conditions } : {};

  // Pagination
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));

  const skip = (page - 1) * limit;

  // Sorting
  const allowedSortFields = ["createdAt", "firstName", "company"];

  const sortBy = allowedSortFields.includes(query.sortBy)
    ? query.sortBy
    : "createdAt";

  const sortOrder = query.order === "asc" ? 1 : -1;

  const sort = { [sortBy]: sortOrder };

  const [leads, totalLeads] = await Promise.all([
    Lead.find(filter)
      .populate("assignedTo", "name email")
      .sort(sort)
      .skip(skip)
      .limit(limit),

    Lead.countDocuments(filter),
  ]);

  return {
    leads,
    pagination: {
      currentPage: page,
      limit,
      totalLeads,
      totalPages: Math.ceil(totalLeads / limit),
      hasNextPage: page * limit < totalLeads,
      hasPrevPage: page > 1,
    },
  };
};

// Get lead by ID
export const getLeadById = async (leadId, currentUser) => {
  const lead = await Lead.findById(leadId).populate(
    "assignedTo",
    "name email manager",
  );

  if (!lead) {
    throw new ApiError(404, "Lead not found");
  }

  if (
    currentUser.role === "employee" &&
    String(lead.assignedTo?._id) !== String(currentUser._id)
  ) {
    throw new ApiError(403, "You cannot access this lead");
  }

  if (
    currentUser.role === "manager" &&
    String(lead.assignedTo?.manager) !== String(currentUser._id) &&
    String(lead.assignedTo?._id) !== String(currentUser._id)
  ) {
    throw new ApiError(403, "You cannot access this lead");
  }

  return lead;
};

// Update lead
export const updateLead = async (leadId, updates, currentUser) => {
  const lead = await Lead.findById(leadId);

  if (!lead) {
    throw new ApiError(404, "Lead not found");
  }

  if (
    currentUser.role === "employee" &&
    String(lead.assignedTo) !== String(currentUser._id)
  ) {
    throw new ApiError(403, "You cannot update this lead");
  }

  if (currentUser.role === "manager") {
    const assignedEmployee = lead.assignedTo
      ? await User.findById(lead.assignedTo)
      : null;

    if (
      String(lead.assignedTo) !== String(currentUser._id) &&
      String(assignedEmployee?.manager) !== String(currentUser._id)
    ) {
      throw new ApiError(403, "You cannot update this lead");
    }
  }

  if (updates.assignedTo !== undefined) {
    if (currentUser.role === "manager" && !updates.assignedTo) {
      throw new ApiError(403, "Managers cannot unassign leads");
    }
    const employee = updates.assignedTo
      ? await User.findById(updates.assignedTo)
      : null;

    if (
      updates.assignedTo &&
      (!employee || employee.role !== "employee" || !employee.isActive)
    ) {
      throw new ApiError(400, "Invalid or inactive employee");
    }

    if (
      currentUser.role === "manager" &&
      employee &&
      String(employee.manager) !== String(currentUser._id)
    ) {
      throw new ApiError(403, "You can only assign leads to your team");
    }

    if (currentUser.role === "employee") {
      throw new ApiError(403, "You cannot change lead assignments");
    }
  }

  Object.assign(lead, updates);

  await lead.save();

  return lead;
};

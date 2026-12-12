import mongoose from "mongoose";
import Lead from "./lead.model.js";
import User from "../../models/user.model.js";
import ApiError from "../../utils/ApiError.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const validateUserRole = (currentUser) => {
  if (!["admin", "manager", "employee"].includes(currentUser.role)) {
    throw new ApiError(403, "You do not have permission to access leads");
  }
};

// Get manager's team IDs
const getManagerTeamIds = async (managerId) => {
  const teamMembers = await User.find({
    manager: managerId,
    role: "employee",
  }).select("_id");

  return teamMembers.map((member) => member._id);
};

// Get leads visible to the current user
const getLeadAccessFilter = async (currentUser) => {
  validateUserRole(currentUser);

  if (currentUser.role === "admin") {
    return {};
  }

  if (currentUser.role === "employee") {
    return { assignedTo: currentUser._id };
  }

  const teamIds = await getManagerTeamIds(currentUser._id);

  return {
    assignedTo: { $in: [...teamIds, currentUser._id] },
  };
};

// Validate lead assignment
const validateLeadAssignee = async (assigneeId, currentUser) => {
  if (!mongoose.Types.ObjectId.isValid(assigneeId)) {
    throw new ApiError(400, "Invalid assigned employee ID");
  }

  const employee = await User.findById(assigneeId);

  if (!employee || employee.role !== "employee" || !employee.isActive) {
    throw new ApiError(400, "Invalid or inactive employee");
  }

  if (
    currentUser.role === "manager" &&
    String(employee.manager) !== String(currentUser._id)
  ) {
    throw new ApiError(403, "You can only assign leads to your team");
  }

  if (!["admin", "manager"].includes(currentUser.role)) {
    throw new ApiError(403, "You cannot change lead assignments");
  }

  return employee._id;
};

// Create a new lead
export const createLead = async (leadData, currentUser) => {
  validateUserRole(currentUser);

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
    finalAssignee = await validateLeadAssignee(finalAssignee, currentUser);
  }

  return await Lead.create({
    ...data,
    assignedTo: finalAssignee,
  });
};

// Get all leads with role-based access, search, filters and pagination
export const getAllLeads = async (currentUser, query = {}) => {
  const accessFilter = await getLeadAccessFilter(currentUser);
  const conditions = [accessFilter];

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

  const filter = { $and: conditions };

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
  if (!mongoose.Types.ObjectId.isValid(leadId)) {
    throw new ApiError(400, "Invalid lead ID");
  }

  const accessFilter = await getLeadAccessFilter(currentUser);

  const lead = await Lead.findOne({
    _id: leadId,
    ...accessFilter,
  }).populate("assignedTo", "name email manager");

  if (!lead) {
    throw new ApiError(404, "Lead not found");
  }

  return lead;
};

// Update lead
export const updateLead = async (leadId, updates, currentUser) => {
  if (!mongoose.Types.ObjectId.isValid(leadId)) {
    throw new ApiError(400, "Invalid lead ID");
  }

  const accessFilter = await getLeadAccessFilter(currentUser);

  const lead = await Lead.findOne({
    _id: leadId,
    ...accessFilter,
  });

  if (!lead) {
    throw new ApiError(404, "Lead not found");
  }

  const data = { ...updates };

  if (data.assignedTo !== undefined) {
    if (currentUser.role === "employee") {
      throw new ApiError(403, "You cannot change lead assignments");
    }

    if (data.assignedTo === null) {
      if (currentUser.role !== "admin") {
        throw new ApiError(403, "Managers cannot unassign leads");
      }
    } else {
      data.assignedTo = await validateLeadAssignee(
        data.assignedTo,
        currentUser,
      );
    }
  }

  Object.assign(lead, data);

  await lead.save();

  return lead;
};

// Delete lead
export const deleteLead = async (leadId, currentUser) => {
  if (!mongoose.Types.ObjectId.isValid(leadId)) {
    throw new ApiError(400, "Invalid lead ID");
  }

  // Only admins and managers can delete leads
  if (!["admin", "manager"].includes(currentUser.role)) {
    throw new ApiError(403, "You do not have permission to delete leads");
  }

  // Reuse existing role-based access restrictions
  const accessFilter = await getLeadAccessFilter(currentUser);

  const lead = await Lead.findOneAndDelete({
    _id: leadId,
    ...accessFilter,
  });

  if (!lead) {
    throw new ApiError(404, "Lead not found");
  }

  return lead;
};

import Lead from "./lead.model.js";
import User from "../../models/user.model.js";
import ApiError from "../../utils/ApiError.js";

// Create a new lead
export const createLead = async (leadData, currentUser) => {
  const { assignedTo, ...data } = leadData;

  let finalAssignee = assignedTo || null;

  // Employees can only create leads assigned to themselves
  if (currentUser.role === "employee") {
    if (assignedTo && String(assignedTo) !== String(currentUser._id)) {
      throw new ApiError(403, "You can only assign leads to yourself");
    }

    finalAssignee = currentUser._id;
  }

  // Validate assigned employee
  if (finalAssignee) {
    const employee = await User.findById(finalAssignee);

    if (!employee || employee.role !== "employee" || !employee.isActive) {
      throw new ApiError(400, "Invalid or inactive employee");
    }

    // Managers can assign leads only to their own team
    if (
      currentUser.role === "manager" &&
      String(employee.manager) !== String(currentUser._id)
    ) {
      throw new ApiError(403, "You can only assign leads to your team");
    }
  }

  const lead = await Lead.create({
    ...data,
    assignedTo: finalAssignee,
  });

  return lead;
};

// Get all leads
export const getAllLeads = async (currentUser) => {
  let filter = {};

  if (currentUser.role === "employee") {
    filter.assignedTo = currentUser._id;
  }

  if (currentUser.role === "manager") {
    const teamMembers = await User.find({
      manager: currentUser._id,
      role: "employee",
    }).select("_id");

    const teamIds = teamMembers.map((member) => member._id);

    filter.assignedTo = { $in: [...teamIds, currentUser._id] };
  }

  const leads = await Lead.find(filter)
    .populate("assignedTo", "name email")
    .sort({ createdAt: -1 });

  return leads;
};


export const getLeadById = async (leadId, currentUser) => {
  const lead = await Lead.findById(leadId).populate("assignedTo", "name email");

  if (!lead) {
    throw new ApiError(404, "Lead not found");
  }

  // Employees can only view their own leads
  if (
    currentUser.role === "employee" &&
    String(lead.assignedTo?._id) !== String(currentUser._id)
  ) {
    throw new ApiError(403, "You cannot access this lead");
  }

  // Managers can view their own team's leads
  if (
    currentUser.role === "manager" &&
    String(lead.assignedTo?.manager) !== String(currentUser._id) &&
    String(lead.assignedTo?._id) !== String(currentUser._id)
  ) {
    throw new ApiError(403, "You cannot access this lead");
  }

  return lead;
};



export const updateLead = async (leadId, updates, currentUser) => {
  const lead = await Lead.findById(leadId);

  if (!lead) {
    throw new ApiError(404, "Lead not found");
  }

  // Check employee access
  if (
    currentUser.role === "employee" &&
    String(lead.assignedTo) !== String(currentUser._id)
  ) {
    throw new ApiError(403, "You cannot update this lead");
  }

  // Check manager access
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

  // Validate new assignment
  if (updates.assignedTo !== undefined) {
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


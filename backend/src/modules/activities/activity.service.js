import Activity from "./activity.model.js";
import Lead from "../leads/lead.model.js";
import Contact from "../contacts/contact.model.js";
import Account from "../accounts/account.model.js";
import Deal from "../deals/deal.model.js";
import User from "../../models/user.model.js";
import ApiError from "../../utils/ApiError.js";

// Get manager's team members
const getManagerTeamIds = async (managerId) => {
  const teamMembers = await User.find({
    manager: managerId,
    role: "employee",
  }).select("_id");

  return teamMembers.map((member) => member._id);
};

// Validate access to the linked CRM record
const validateRelatedRecordAccess = async (relatedTo, relatedId, user) => {
  const relatedModels = {
    lead: { model: Lead, ownerField: "assignedTo" },
    contact: { model: Contact, ownerField: "owner" },
    account: { model: Account, ownerField: "owner" },
    deal: { model: Deal, ownerField: "owner" },
  };

  const config = relatedModels[relatedTo];

  if (!config) {
    throw new ApiError(400, "Invalid related record type");
  }

  const record = await config.model.findById(relatedId);

  if (!record) {
    throw new ApiError(404, `${relatedTo} not found`);
  }

  if (user.role === "admin") {
    return record;
  }

  const ownerId = record[config.ownerField];

  if (!ownerId) {
    throw new ApiError(403, "You cannot access an unassigned record");
  }

  if (user.role === "employee") {
    if (String(ownerId) !== String(user._id)) {
      throw new ApiError(403, "You cannot access this related record");
    }

    return record;
  }

  if (user.role === "manager") {
    const teamIds = await getManagerTeamIds(user._id);

    const allowedIds = [String(user._id), ...teamIds.map(String)];

    if (!allowedIds.includes(String(ownerId))) {
      throw new ApiError(403, "You cannot access this related record");
    }

    return record;
  }

  throw new ApiError(403, "You do not have permission to access this record");
};

// Check whether a user can access an existing Activity
const findAccessibleActivity = async (activityId, user) => {
  const activity = await Activity.findById(activityId);

  if (!activity) {
    throw new ApiError(404, "Activity not found");
  }

  if (user.role === "admin") {
    return activity;
  }

  if (user.role === "employee") {
    if (String(activity.performedBy) !== String(user._id)) {
      throw new ApiError(403, "You cannot access this activity");
    }

    return activity;
  }

  if (user.role === "manager") {
    const teamIds = await getManagerTeamIds(user._id);

    const allowedIds = [String(user._id), ...teamIds.map(String)];

    if (!allowedIds.includes(String(activity.performedBy))) {
      throw new ApiError(403, "You cannot access this activity");
    }

    return activity;
  }

  throw new ApiError(403, "You do not have permission to access activities");
};

// Create Activity
export const createActivity = async (activityData, user) => {
  await validateRelatedRecordAccess(
    activityData.relatedTo,
    activityData.relatedId,
    user,
  );

  return await Activity.create({
    ...activityData,
    performedBy: user._id,
  });
};

// Get All Activities
export const getAllActivities = async (user) => {
  let filter = {};

  if (user.role === "employee") {
    filter = { performedBy: user._id };
  } else if (user.role === "manager") {
    const teamIds = await getManagerTeamIds(user._id);

    filter = {
      performedBy: {
        $in: [user._id, ...teamIds],
      },
    };
  } else if (user.role !== "admin") {
    throw new ApiError(403, "You do not have permission to access activities");
  }

  return await Activity.find(filter)
    .populate("performedBy", "name email")
    .sort({ activityDate: -1 });
};

// Get Activity By ID
export const getActivityById = async (activityId, user) => {
  const activity = await findAccessibleActivity(activityId, user);

  return await activity.populate("performedBy", "name email");
};

// Update Activity
export const updateActivity = async (activityId, updates, user) => {
  const activity = await findAccessibleActivity(activityId, user);

  // Preserve original performer
  const allowedFields = [
    "subject",
    "description",
    "type",
    "outcome",
    "activityDate",
    "relatedTo",
    "relatedId",
  ];

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      activity[field] = updates[field];
    }
  }

  await activity.save();

  return await activity.populate("performedBy", "name email");
};

// Delete Activity
export const deleteActivity = async (activityId, user) => {
  const activity = await findAccessibleActivity(activityId, user);

  if (user.role !== "admin" && user.role !== "manager") {
    throw new ApiError(403, "You do not have permission to delete activities");
  }

  await activity.deleteOne();

  return activity;
};

import Activity from "./activity.model.js";
import ApiError from "../../utils/ApiError.js";

export const createActivity = async (activityData, userId) => {
  const activity = await Activity.create({
    ...activityData,
    performedBy: userId,
  });

  return activity;
};

export const getAllActivities = async () => {
  return await Activity.find()
    .populate("performedBy", "name email")
    .sort({ activityDate: -1 });
};

export const getActivityById = async (activityId) => {
  const activity = await Activity.findById(activityId).populate(
    "performedBy",
    "name email",
  );

  if (!activity) {
    throw new ApiError(404, "Activity not found");
  }

  return activity;
};

export const updateActivity = async (activityId, updates) => {
  const activity = await Activity.findByIdAndUpdate(activityId, updates, {
    new: true,
    runValidators: true,
  }).populate("performedBy", "name email");

  if (!activity) {
    throw new ApiError(404, "Activity not found");
  }

  return activity;
};

export const deleteActivity = async (activityId) => {
  const activity = await Activity.findByIdAndDelete(activityId);

  if (!activity) {
    throw new ApiError(404, "Activity not found");
  }

  return activity;
};

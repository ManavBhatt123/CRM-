import api from "./api";

export const getActivities = async () => {
  const response = await api.get("/activities");
  return response.data.data.activities;
};

export const getActivityById = async (activityId) => {
  const response = await api.get(`/activities/${activityId}`);
  return response.data.data.activity;
};

export const createActivity = async (activityData) => {
  const response = await api.post("/activities", activityData);
  return response.data.data.activity;
};

export const updateActivity = async (activityId, activityData) => {
  const response = await api.patch(`/activities/${activityId}`, activityData);
  return response.data.data.activity;
};

export const deleteActivity = async (activityId) => {
  const response = await api.delete(`/activities/${activityId}`);
  return response.data;
};

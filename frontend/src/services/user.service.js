import api from "./api";

// Get all users (Admin only)
export const getAllUsers = async () => {
  const response = await api.get("/users");
  return response.data.data.users;
};

// Get team members (Manager only)
export const getTeamMembers = async () => {
  const response = await api.get("/users/team");
  return response.data.data.employees;
};

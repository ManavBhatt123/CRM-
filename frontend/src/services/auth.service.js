import api from "./api";

// Login user
export const loginUser = async (credentials) => {
  const response = await api.post("/auth/login", credentials);
  return response.data.data;
};

// Get currently authenticated user
export const getCurrentUser = async () => {
  const response = await api.get("/auth/me");
  return response.data.data.user;
};

// Register user
export const registerUser = async (userData) => {
  const response = await api.post("/auth/register", userData);
  return response.data.data;
};

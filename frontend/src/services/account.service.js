import api from "./api";

// Get all accounts with search, filters, pagination and sorting
export const getAccounts = async (params = {}) => {
  const response = await api.get("/accounts", { params });
  return response.data.data;
};

// Get a single account
export const getAccountById = async (accountId) => {
  const response = await api.get(`/accounts/${accountId}`);
  return response.data.data.account;
};

// Create an account
export const createAccount = async (accountData) => {
  const response = await api.post("/accounts", accountData);
  return response.data.data.account;
};

// Update an account
export const updateAccount = async (accountId, accountData) => {
  const response = await api.patch(`/accounts/${accountId}`, accountData);
  return response.data.data.account;
};

// Delete an account
export const deleteAccount = async (accountId) => {
  const response = await api.delete(`/accounts/${accountId}`);
  return response.data;
};

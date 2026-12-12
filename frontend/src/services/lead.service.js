import api from "./api";

// Get all leads with optional filters, search and pagination
export const getLeads = async (params = {}) => {
  const response = await api.get("/leads", { params });

  return response.data.data;
};

// Get a single lead by ID
export const getLeadById = async (id) => {
  const response = await api.get(`/leads/${id}`);

  return response.data.data.lead;
};

// Create a new lead
export const createLead = async (leadData) => {
  const response = await api.post("/leads", leadData);

  return response.data.data.lead;
};

// Update an existing lead
export const updateLead = async (id, leadData) => {
  const response = await api.patch(`/leads/${id}`, leadData);

  return response.data.data.lead;
};

export const deleteLead = async (id) => {
  const response = await api.delete(`/leads/${id}`);
  return response.data;
};

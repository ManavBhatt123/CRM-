import api from "./api";

export const getContacts = async (params = {}) => {
  const response = await api.get("/contacts", { params });
  return response.data.data;
};

export const getContactById = async (contactId) => {
  const response = await api.get(`/contacts/${contactId}`);
  return response.data.data.contact;
};

export const createContact = async (contactData) => {
  const response = await api.post("/contacts", contactData);
  return response.data.data.contact;
};

export const updateContact = async (contactId, contactData) => {
  const response = await api.patch(`/contacts/${contactId}`, contactData);
  return response.data.data.contact;
};

export const deleteContact = async (contactId) => {
  const response = await api.delete(`/contacts/${contactId}`);
  return response.data;
};

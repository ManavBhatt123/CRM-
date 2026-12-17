import api from "./api";

export const getDeals = async (params = {}) => {
  const response = await api.get("/deals", { params });
  return response.data.data;
};

export const getDealById = async (dealId) => {
  const response = await api.get(`/deals/${dealId}`);
  return response.data.data.deal;
};

export const createDeal = async (dealData) => {
  const response = await api.post("/deals", dealData);
  return response.data.data.deal;
};

export const updateDeal = async (dealId, dealData) => {
  const response = await api.patch(`/deals/${dealId}`, dealData);
  return response.data.data.deal;
};

export const deleteDeal = async (dealId) => {
  const response = await api.delete(`/deals/${dealId}`);
  return response.data;
};

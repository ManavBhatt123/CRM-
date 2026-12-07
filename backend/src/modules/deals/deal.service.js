import Deal from "./deal.model.js";
import ApiError from "../../utils/ApiError.js";

export const createDeal = async (dealData) => {
  const deal = await Deal.create(dealData);
  return deal;
};

export const getAllDeals = async () => {
  return await Deal.find()
    .populate("account", "name industry")
    .populate("contact", "firstName lastName email")
    .populate("owner", "name email")
    .sort({ createdAt: -1 });
};

export const getDealById = async (dealId) => {
  const deal = await Deal.findById(dealId)
    .populate("account", "name industry")
    .populate("contact", "firstName lastName email")
    .populate("owner", "name email");

  if (!deal) {
    throw new ApiError(404, "Deal not found");
  }

  return deal;
};

export const updateDeal = async (dealId, updates) => {
  const deal = await Deal.findByIdAndUpdate(dealId, updates, {
    new: true,
    runValidators: true,
  })
    .populate("account", "name industry")
    .populate("contact", "firstName lastName email")
    .populate("owner", "name email");

  if (!deal) {
    throw new ApiError(404, "Deal not found");
  }

  return deal;
};

export const deleteDeal = async (dealId) => {
  const deal = await Deal.findByIdAndDelete(dealId);

  if (!deal) {
    throw new ApiError(404, "Deal not found");
  }

  return deal;
};

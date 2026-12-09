import Lead from "../leads/lead.model.js";
import Account from "../accounts/account.model.js";
import Contact from "../contacts/contact.model.js";
import Deal from "../deals/deal.model.js";
import Task from "../tasks/task.model.js";
import Activity from "../activities/activity.model.js";
import User from "../../models/user.model.js";
import ApiError from "../../utils/ApiError.js";

export const getDashboardStats = async (user) => {
  if (!["admin", "manager", "employee"].includes(user.role)) {
    throw new ApiError(
      403,
      "You do not have permission to access dashboard statistics",
    );
  }

  let teamIds = [];

  if (user.role === "manager") {
    const teamMembers = await User.find({
      manager: user._id,
      role: "employee",
    }).select("_id");

    teamIds = teamMembers.map((member) => member._id);
  }

  // Role-based filters
  let leadFilter = {};
  let taskFilter = {};
  let dealFilter = {};
  let accountFilter = {};
  let contactFilter = {};
  let activityFilter = {};

  if (user.role === "employee") {
    leadFilter = { assignedTo: user._id };

    taskFilter = {
      $or: [{ assignedTo: user._id }, { createdBy: user._id }],
    };

    dealFilter = { owner: user._id };
    accountFilter = { owner: user._id };
    contactFilter = { owner: user._id };
    activityFilter = { performedBy: user._id };
  }

  if (user.role === "manager") {
    const visibleUserIds = [...teamIds, user._id];

    leadFilter = {
      assignedTo: { $in: visibleUserIds },
    };

    taskFilter = {
      $or: [{ assignedTo: { $in: visibleUserIds } }, { createdBy: user._id }],
    };

    dealFilter = { owner: { $in: visibleUserIds } };
    accountFilter = { owner: { $in: visibleUserIds } };
    contactFilter = { owner: { $in: visibleUserIds } };
    activityFilter = { performedBy: { $in: visibleUserIds } };
  }

  const [
    totalLeads,
    totalAccounts,
    totalContacts,
    totalDeals,
    totalTasks,
    totalActivities,
    wonDeals,
    pipelineDeals,
    pendingTasks,
    completedTasks,
    overdueTasks,
    leadStatusStats,
    dealStageStats,
  ] = await Promise.all([
    Lead.countDocuments(leadFilter),
    Account.countDocuments(accountFilter),
    Contact.countDocuments(contactFilter),
    Deal.countDocuments(dealFilter),
    Task.countDocuments(taskFilter),
    Activity.countDocuments(activityFilter),

    Deal.find({
      ...dealFilter,
      stage: "won",
    }).select("value"),

    Deal.find({
      ...dealFilter,
      stage: { $nin: ["won", "lost"] },
    }).select("value"),

    Task.countDocuments({
      ...taskFilter,
      status: "pending",
    }),

    Task.countDocuments({
      ...taskFilter,
      status: "completed",
    }),

    Task.countDocuments({
      ...taskFilter,
      dueDate: { $lt: new Date() },
      status: { $nin: ["completed", "cancelled"] },
    }),

    Lead.aggregate([
      { $match: leadFilter },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]),

    Deal.aggregate([
      { $match: dealFilter },
      {
        $group: {
          _id: "$stage",
          count: { $sum: 1 },
          totalValue: { $sum: "$value" },
        },
      },
    ]),
  ]);

  const totalRevenue = wonDeals.reduce(
    (total, deal) => total + (deal.value || 0),
    0,
  );

  const pipelineValue = pipelineDeals.reduce(
    (total, deal) => total + (deal.value || 0),
    0,
  );

  return {
    totalLeads,
    totalAccounts,
    totalContacts,
    totalDeals,
    totalTasks,
    totalActivities,
    totalRevenue,
    pipelineValue,
    wonDealsCount: wonDeals.length,
    pendingTasks,
    completedTasks,
    overdueTasks,
    leadStatusStats,
    dealStageStats,
  };
};

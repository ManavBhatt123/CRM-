import { useEffect, useState } from "react";
import { getDashboardStats } from "../services/dashboard.service";

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await getDashboardStats();
        setStats(data);
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load dashboard statistics.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return <p>Loading dashboard...</p>;
  }

  if (error) {
    return <p className="text-red-400">{error}</p>;
  }

  const cards = [
    { label: "Total Leads", value: stats.totalLeads },
    { label: "Total Accounts", value: stats.totalAccounts },
    { label: "Total Contacts", value: stats.totalContacts },
    { label: "Total Deals", value: stats.totalDeals },
    { label: "Total Tasks", value: stats.totalTasks },
    { label: "Total Activities", value: stats.totalActivities },
    {
      label: "Total Revenue",
      value: `₹${Number(stats.totalRevenue).toLocaleString("en-IN")}`,
    },
    {
      label: "Pipeline Value",
      value: `₹${Number(stats.pipelineValue).toLocaleString("en-IN")}`,
    },
    { label: "Won Deals", value: stats.wonDealsCount },
    { label: "Pending Tasks", value: stats.pendingTasks },
    { label: "Completed Tasks", value: stats.completedTasks },
    { label: "Overdue Tasks", value: stats.overdueTasks },
  ];

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Dashboard Overview</h1>

      <p className="mb-8 text-gray-400">
        Here's an overview of your CRM performance.
      </p>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-lg border border-gray-700 bg-gray-800 p-5"
          >
            <p className="text-sm text-gray-400">{card.label}</p>

            <h2 className="mt-3 text-2xl font-bold text-white">
              {card.value ?? 0}
            </h2>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Dashboard;

import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Building2,
  Contact,
  Handshake,
  ClipboardList,
  Activity,
  Settings,
} from "lucide-react";

const navigation = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Leads", path: "/leads", icon: Users },
  { name: "Accounts", path: "/accounts", icon: Building2 },
  { name: "Contacts", path: "/contacts", icon: Contact },
  { name: "Deals", path: "/deals", icon: Handshake },
  { name: "Tasks", path: "/tasks", icon: ClipboardList },
  { name: "Activities", path: "/activities", icon: Activity },
];

function Sidebar() {
  return (
    <aside className="flex min-h-screen w-64 flex-col border-r border-gray-800 bg-gray-950 text-white">
      {/* Brand */}
      <div className="border-b border-gray-800 px-6 py-6">
        <h1 className="text-2xl font-bold tracking-tight">
          Relentra<span className="text-blue-500">.</span>
        </h1>
        <p className="mt-1 text-xs text-gray-500">CRM Workspace</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-2 px-4 py-6">
        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">
          Workspace
        </p>

        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-gray-400 hover:bg-gray-800 hover:text-white"
                }`
              }
            >
              <Icon size={19} />
              {item.name}
            </NavLink>
          );
        })}
      </nav>

      {/* Settings */}
      <div className="border-t border-gray-800 p-4">
        <button className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-gray-400 transition hover:bg-gray-800 hover:text-white">
          <Settings size={19} />
          Settings
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;

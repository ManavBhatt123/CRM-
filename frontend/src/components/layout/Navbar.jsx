import { useAuth } from "../../hooks/useAuth";
import { LogOut, UserCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <header className="flex h-20 items-center justify-between border-b border-gray-800 bg-gray-950 px-8">
      {/* Page heading */}
      <div>
        <h2 className="text-lg font-semibold text-white">Workspace</h2>
        <p className="text-sm text-gray-500">
          Manage your business relationships
        </p>
      </div>

      {/* User profile */}
      <div className="flex items-center gap-5">
        <div className="flex items-center gap-3">
          <UserCircle size={34} className="text-gray-400" />

          <div>
            <p className="text-sm font-medium text-white">
              {user?.name || "User"}
            </p>

            <p className="text-xs capitalize text-gray-500">
              {user?.role || "Employee"}
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-lg border border-gray-700 px-3 py-2 text-sm text-gray-300 transition hover:bg-gray-800 hover:text-white"
        >
          <LogOut size={17} />
          Logout
        </button>
      </div>
    </header>
  );
}

export default Navbar;

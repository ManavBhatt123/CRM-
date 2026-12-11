import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

function MainLayout() {
  return (
    <div className="flex min-h-screen bg-gray-950">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar />

        <main className="flex-1 overflow-y-auto bg-gray-900 p-8 text-white">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default MainLayout;

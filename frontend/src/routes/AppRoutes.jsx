import { BrowserRouter, Routes, Route } from "react-router-dom";

import LoginPage from "../pages/LoginPage";
import Dashboard from "../pages/Dashboard";
import ProtectedRoute from "./ProtectedRoute";
import MainLayout from "../components/layout/MainLayout";
import LeadsPage from "../pages/leads/LeadsPage";
import AccountsPage from "../pages/accounts/AccountsPage";
import ContactsPage from "../pages/contacts/ContactsPage";
import DealsPage from "../pages/deals/DealsPage";
import TasksPage from "../pages/tasks/TasksPage";
import ActivitiesPage from "../pages/activities/ActivitiesPage";

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public route */}
        <Route path="/" element={<LoginPage />} />

        {/* Protected application */}
        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />

            {/* Leads */}
            <Route path="/leads" element={<LeadsPage />} />
            <Route path="/leads/:id" element={<LeadsPage />} />

            {/* Accounts */}
            <Route path="/accounts" element={<AccountsPage />} />
            <Route path="/accounts/:id" element={<AccountsPage />} />

            <Route path="/contacts" element={<ContactsPage />} />
            <Route path="/contacts/:id" element={<ContactsPage />} />

            <Route path="/deals" element={<DealsPage />} />
            <Route path="/deals/:id" element={<DealsPage />} />

            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/tasks/:id" element={<TasksPage />} />

            <Route path="/activities" element={<ActivitiesPage />} />
            <Route path="/activities/:id" element={<ActivitiesPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;

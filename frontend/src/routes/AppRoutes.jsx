import { BrowserRouter, Routes, Route } from "react-router-dom";

function Dashboard() {
  return <h1>Relentra CRM Dashboard</h1>;
}

function Login() {
  return <h1>Relentra CRM Login</h1>;
}

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;

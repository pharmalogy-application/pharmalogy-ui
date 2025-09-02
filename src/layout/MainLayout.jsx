// src/layout/MainLayout.jsx
import Sidebar from "./Sidebar";
import { Outlet, useLocation } from "react-router-dom";

const MainLayout = () => {
  const location = useLocation();
  const isLoginPage = location.pathname.includes("login");

  return (
    <div className="flex min-h-screen bg-background text-gray-900">
      {!isLoginPage && <Sidebar />}
      <main className="flex-1 p-6 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
};

export default MainLayout;

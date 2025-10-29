// src/layout/MainLayout.jsx
import Sidebar from "./Sidebar";
import { Outlet, useLocation } from "react-router-dom";

const MainLayout = () => {
  const location = useLocation();
  const isLoginPage = location.pathname.includes("login");

  return (
    <div className="flex min-h-screen bg-background text-gray-900">
      {/* Sidebar stays fixed */}
      {!isLoginPage && (
        <div className="fixed top-0 left-0 h-full w-64 bg-white shadow-md z-10">
          <Sidebar />
        </div>
      )}

      {/* Main content area that scrolls vertically */}
      <main
        className={`flex-1 p-6 ml-64 ${!isLoginPage ? "overflow-y-auto" : ""}`}
      >
        <Outlet />
      </main>
    </div>
  );
};

export default MainLayout;

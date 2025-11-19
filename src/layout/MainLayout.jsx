// src/layout/MainLayout.jsx
import Sidebar from "./Sidebar";
import { Outlet, useLocation } from "react-router-dom";
import { useState } from "react";

const MainLayout = () => {
  const location = useLocation();
  const isLoginPage = location.pathname.includes("login");

  const [sidebarWidth, setSidebarWidth] = useState(260);

  return (
    <div className="flex min-h-screen bg-background text-gray-900">
      {/* Sidebar */}
      {!isLoginPage && (
        <div
          className="fixed top-0 left-0 h-full bg-white shadow-md z-10 transition-all duration-300"
          style={{ width: sidebarWidth }}
        >
          <Sidebar setSidebarWidth={setSidebarWidth} />
        </div>
      )}

      {/* MAIN CONTENT — margin-left depends on sidebar width */}
      <main
        className="flex-1 p-6 transition-all duration-300"
        style={!isLoginPage ? { marginLeft: sidebarWidth } : {}}
      >
        <Outlet />
      </main>
    </div>
  );
};

export default MainLayout;

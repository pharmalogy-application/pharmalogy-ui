// src/layout/Sidebar.jsx
import { NavLink } from "react-router-dom";
import appRoutes from "../routes/appRoutes";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useEffect } from "react";

const Sidebar = ({ setSidebarWidth }) => {
  const [isOpen, setIsOpen] = useState(false);

  // 🔥 This updates MainLayout whenever sidebar opens/collapses
  useEffect(() => {
    setSidebarWidth(isOpen ? 260 : 70);
  }, [isOpen, setSidebarWidth]);

  return (
    <motion.aside
      animate={{ width: isOpen ? 260 : 70 }}
      transition={{ duration: 0.25, ease: "easeInOut" }}
      className="bg-sidebar border-r border-brand-100 p-4 flex flex-col overflow-hidden h-full relative"
      onMouseEnter={() => {
        setIsOpen(true);
      }}
      onMouseLeave={() => {
        setIsOpen(false);
      }}
    >
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="absolute -right-3 top-6 z-50 bg-white border shadow-md rounded-full p-1 hover:bg-brand-50 transition"
      >
        {isOpen ? (
          <ChevronLeft size={18} className="text-brand-600" />
        ) : (
          <ChevronRight size={18} className="text-brand-600" />
        )}
      </button>

      {/* Brand Title */}
      <div className="flex items-center mb-6">
        <motion.h1
          animate={{ opacity: isOpen ? 1 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-xl font-extrabold whitespace-nowrap overflow-hidden"
        >
          <span className="bg-brand-500 bg-clip-text text-transparent">
            Pharmalogy
          </span>
        </motion.h1>

        {!isOpen && (
          <div className="w-full flex justify-center">
            <span className="text-brand-600 font-bold text-sm">P</span>
          </div>
        )}
      </div>

      {/* Menu Label */}
      <motion.div
        animate={{ opacity: isOpen ? 1 : 0, height: isOpen ? "auto" : 0 }}
        className="mb-4 px-3 py-2 rounded-lg bg-brand-50 text-brand-700 text-sm overflow-hidden"
      >
        Menu
      </motion.div>

      {/* Navigation */}
      <nav className="space-y-1">
        {appRoutes
          .filter((route) => !route.hidden)
          .map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-150 ${
                  isActive
                    ? "bg-brand-600 text-white shadow-sm"
                    : "text-gray-700 hover:bg-brand-50 hover:text-brand-700"
                }`
              }
            >
              {Icon ? (
                <Icon className="h-5 w-5 shrink-0 opacity-80 group-hover:opacity-100" />
              ) : (
                <span className="h-2 w-2 rounded-full bg-brand-400" />
              )}

              <motion.span
                animate={{
                  opacity: isOpen ? 1 : 0,
                  x: isOpen ? 0 : -10,
                }}
                transition={{ duration: 0.2 }}
                className="font-medium whitespace-nowrap overflow-hidden"
              >
                {label}
              </motion.span>
            </NavLink>
          ))}
      </nav>

      {/* Version */}
      <motion.div
        animate={{ opacity: isOpen ? 1 : 0 }}
        className="mt-auto pt-6 text-xs text-gray-400"
      >
        v1.0 BETA (Test env.)
      </motion.div>
    </motion.aside>
  );
};

export default Sidebar;

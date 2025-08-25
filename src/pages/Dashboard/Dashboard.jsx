// src/pages/Dashboard/Dashboard.jsx
import React from "react";
import {
  HiTrendingUp,
  HiUserGroup,
  HiShoppingCart,
  HiCash,
} from "react-icons/hi";
import { useAppDispatch, useAppSelector, toggleSidebar } from "../../store";

const StatCard = ({ title, value, icon: IconComponent, trend }) => (
  <div className="bg-surface rounded-xl border border-brand-100 p-5 shadow-sm">
    <div className="flex items-center justify-between">
      <div>
        <div className="text-sm text-gray-500">{title}</div>
        <div className="mt-1 text-2xl font-bold text-gray-900">{value}</div>
      </div>
      <div className="h-10 w-10 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center">
        {React.createElement(IconComponent, { className: "h-5 w-5" })}
      </div>
    </div>
    {trend && (
      <div className="mt-3 inline-flex items-center gap-1 text-sm text-brand-700">
        <HiTrendingUp className="h-4 w-4" />
        <span>{trend}</span>
      </div>
    )}
  </div>
);

const SectionCard = ({ title, children, action }) => (
  <div className="bg-surface rounded-xl border border-gray-200 p-5 shadow-sm">
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-base font-semibold text-gray-800">{title}</h3>
      {action}
    </div>
    {children}
  </div>
);

const Dashboard = () => {
  const dispatch = useAppDispatch();
  const sidebarCollapsed = useAppSelector((s) => s.ui.sidebarCollapsed);
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-extrabold bg-gradient-to-r from-brand-700 to-brand-500 bg-clip-text text-transparent">
            Welcome back
          </h2>
          <p className="text-gray-500">
            Here is what’s happening with your pharmacy today.
          </p>
        </div>
        <button
          onClick={() => dispatch(toggleSidebar())}
          className="px-3 py-2 rounded-md text-sm font-medium bg-brand-600 text-white hover:bg-brand-700"
        >
          {sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Revenue"
          value="$12,480"
          icon={HiCash}
          trend="+8.3% this week"
        />
        <StatCard
          title="Orders"
          value="1,254"
          icon={HiShoppingCart}
          trend="+3.1% this week"
        />
        <StatCard
          title="Customers"
          value="4,892"
          icon={HiUserGroup}
          trend="+1.2% this week"
        />
        <StatCard
          title="ARPU"
          value="$2.55"
          icon={HiTrendingUp}
          trend="+0.9% this week"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <SectionCard
          title="Sales Overview"
          action={
            <button className="text-sm text-brand-700 hover:underline">
              View report
            </button>
          }
        >
          <div className="h-56 rounded-lg bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-700">
            Chart placeholder
          </div>
        </SectionCard>

        <SectionCard title="Top Products">
          <div className="space-y-3">
            {["Paracetamol 500mg", "Amoxicillin 250mg", "Ibuprofen 200mg"].map(
              (p, i) => (
                <div key={p} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="h-2.5 w-2.5 rounded-full bg-brand-400" />
                    <span className="text-gray-700">{p}</span>
                  </div>
                  <span className="text-gray-500">
                    {[324, 278, 241][i]} sold
                  </span>
                </div>
              )
            )}
          </div>
        </SectionCard>

        <SectionCard title="Recent Activity">
          <ul className="space-y-3">
            {[
              "New order #10234 created",
              "User Sarah Johnson signed up",
              "Stock updated for Ibuprofen",
            ].map((a) => (
              <li key={a} className="text-gray-700">
                {a}
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </div>
  );
};

export default Dashboard;

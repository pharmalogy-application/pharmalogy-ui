// src/pages/Dashboard/Dashboard.jsx
import React, { useEffect } from "react";
import {
  HiTrendingUp,
  HiUserGroup,
  HiShoppingCart,
  HiCash,
  HiExclamation,
} from "react-icons/hi";
import {
  useAppDispatch,
  useAppSelector,
  toggleSidebar,
  logout,
} from "../../store";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Line, Bar, Doughnut } from "react-chartjs-2";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import axios from "../../api/axiosInstance";
import { BiLogOut } from "react-icons/bi";

// Register chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

//
// Reusable Cards
//
const StatCard = ({
  title,
  value,
  icon: IconComponent,
  trend,
  color = "brand",
}) => (
  <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
    <div className="flex items-center justify-between">
      <div>
        <div className="text-sm text-gray-500">{title}</div>
        <div className="mt-1 text-2xl font-bold text-gray-900">{value}</div>
      </div>
      <div
        className={`h-10 w-10 rounded-lg flex items-center justify-center ${
          color === "brand"
            ? "bg-purple-100 text-purple-700"
            : color === "green"
            ? "bg-green-100 text-green-700"
            : color === "red"
            ? "bg-red-100 text-red-700"
            : "bg-blue-100 text-blue-700"
        }`}
      >
        {React.createElement(IconComponent, { className: "h-5 w-5" })}
      </div>
    </div>
    {trend && (
      <div
        className={`mt-3 inline-flex items-center gap-1 text-sm ${
          color === "brand"
            ? "text-purple-700"
            : color === "green"
            ? "text-green-700"
            : color === "red"
            ? "text-red-700"
            : "text-blue-700"
        }`}
      >
        <HiTrendingUp className="h-4 w-4" />
        <span>{trend}</span>
      </div>
    )}
  </div>
);

const SectionCard = ({ title, children, action, className = "" }) => (
  <div
    className={`bg-white rounded-xl border border-gray-200 p-5 shadow-sm ${className}`}
  >
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-base font-semibold text-gray-800">{title}</h3>
      {action}
    </div>
    {children}
  </div>
);

const ExpirationItem = ({ name, daysLeft, quantity }) => (
  <div className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded-lg">
    <div className="flex items-center gap-3">
      <HiExclamation className="h-5 w-5 text-red-600" />
      <div>
        <div className="font-medium text-gray-900">{name}</div>
        <div className="text-sm text-red-600">{daysLeft} days left</div>
      </div>
    </div>
    <div className="text-right">
      <div className="text-sm text-gray-500">Qty: {quantity}</div>
    </div>
  </div>
);

const ProductInsight = ({ name, sales, profit, trend }) => (
  <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
    <div className="flex items-center gap-3">
      <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center">
        <span className="text-xs font-bold text-purple-700">
          {name.charAt(0)}
        </span>
      </div>
      <div>
        <div className="font-medium text-gray-900">{name}</div>
        <div className="text-sm text-gray-500">{sales} units sold</div>
      </div>
    </div>
    <div className="text-right">
      <div className="font-medium text-green-600">${profit}</div>
      <div
        className={`text-sm ${trend > 0 ? "text-green-600" : "text-red-600"}`}
      >
        {trend > 0 ? "+" : ""}
        {trend}%
      </div>
    </div>
  </div>
);

//
// Chart Data
//
const salesData = {
  labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"],
  datasets: [
    {
      label: "Sales (₹)",
      data: [1200, 1900, 1700, 2200, 2000, 2500, 2800],
      borderColor: "#7C3AED",
      backgroundColor: "rgba(124, 58, 237, 0.2)",
      fill: true,
      tension: 0.3,
    },
  ],
};
const salesOptions = {
  responsive: true,
  plugins: { legend: { position: "top" } },
};

const profitData = {
  labels: ["Q1", "Q2", "Q3", "Q4"],
  datasets: [
    {
      label: "Revenue (₹)",
      data: [12000, 15000, 14000, 17000],
      backgroundColor: "#7C3AED",
    },
    {
      label: "Profit (₹)",
      data: [4000, 6000, 5000, 7000],
      backgroundColor: "#34D399",
    },
  ],
};
const profitOptions = {
  responsive: true,
  plugins: { legend: { position: "top" } },
};

const inventoryData = {
  labels: ["Low Stock", "Out of Stock", "Healthy Stock"],
  datasets: [
    {
      label: "Inventory",
      data: [12, 3, 89],
      backgroundColor: ["#F87171", "#FBBF24", "#34D399"],
    },
  ],
};
const inventoryOptions = {
  responsive: true,
  plugins: { legend: { position: "bottom" } },
};

//
// Main Dashboard
//
const Dashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.authentication.logInUserDetails);

  useEffect(() => {
    const checkSession = async () => {
      try {
        await axios.get("/api/auth/check-session");
      } catch (err) {
        if (err.response?.status === 401) {
          dispatch(logout());
          navigate("/login");
        }
      }
    };

    checkSession();
  }, [dispatch, navigate]);

  const handleLogout = async () => {
    try {
      await axios.post("/api/auth/logout"); // ✅ will proxy via Vite
    } catch (error) {
      console.error("Logout API failed:", error);
    } finally {
      dispatch(logout());
      navigate("/login");
    }
  };
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-extrabold bg-brand-500 bg-clip-text text-transparent">
            Welcome back
          </h2>
          <p className="text-gray-500">
            Here is what's happening with your pharmacy today.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-gray-700 font-medium">
            {user?.fullName || user?.username}
          </span>
          <button
            onClick={handleLogout}
            className="p-2 rounded-full bg-red-100 text-red-600 hover:bg-red-200 transition"
            title="Logout"
          >
            <BiLogOut size={18} />
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Revenue"
          value="₹12,480"
          icon={HiCash}
          trend="+8.3% this week"
          color="green"
        />
        <StatCard
          title="Orders"
          value="1,254"
          icon={HiShoppingCart}
          trend="+3.1% this week"
          color="brand"
        />
        <StatCard
          title="Customers"
          value="4,892"
          icon={HiUserGroup}
          trend="+1.2% this week"
          color="blue"
        />
        <StatCard
          title="Profit Margin"
          value="24.8%"
          icon={HiTrendingUp}
          trend="+2.1% this week"
          color="green"
        />
      </div>

      {/* Sales Overview */}
      <SectionCard
        title="Sales Overview"
        action={
          <button className="text-sm text-purple-700 hover:underline">
            View report
          </button>
        }
        className="xl:col-span-2"
      >
        <div className="h-64">
          <Line
            data={salesData}
            options={{ ...salesOptions, maintainAspectRatio: false }}
          />
        </div>
      </SectionCard>

      {/* Products, Expiring Items, Notes */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <SectionCard title="Top Products & Profit">
          <div className="space-y-3">
            {[
              {
                name: "Paracetamol 500mg",
                sales: 324,
                profit: "1,240",
                trend: 12.5,
              },
              {
                name: "Amoxicillin 250mg",
                sales: 278,
                profit: "890",
                trend: 8.3,
              },
              {
                name: "Ibuprofen 200mg",
                sales: 241,
                profit: "720",
                trend: -2.1,
              },
              {
                name: "Omeprazole 20mg",
                sales: 198,
                profit: "1,120",
                trend: 15.7,
              },
            ].map((product) => (
              <ProductInsight key={product.name} {...product} />
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Expiring Soon ⚠️">
          <div className="space-y-3">
            {[
              { name: "Aspirin 100mg", daysLeft: 3, quantity: 45 },
              { name: "Vitamin D3 1000IU", daysLeft: 5, quantity: 23 },
              { name: "Calcium Carbonate", daysLeft: 7, quantity: 67 },
            ].map((item) => (
              <ExpirationItem key={item.name} {...item} />
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Quick Notes">
          <div className="space-y-3">
            <textarea
              placeholder="Add a note..."
              className="w-full p-3 border border-gray-200 rounded-lg resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              rows="3"
            />
            <div className="space-y-2">
              <div className="p-2 bg-blue-50 border border-blue-200 rounded text-sm text-blue-800">
                <strong>Meeting:</strong> Supplier review tomorrow at 2 PM
              </div>
              <div className="p-2 bg-green-50 border border-green-200 rounded text-sm text-green-800">
                <strong>Stock:</strong> Order more Paracetamol next week
              </div>
              <div className="p-2 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
                <strong>Reminder:</strong> Check expiring inventory
              </div>
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Profit & Inventory Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <SectionCard title="Profit Analysis">
          <div className="h-64">
            <Bar
              data={profitData}
              options={{ ...profitOptions, maintainAspectRatio: false }}
            />
          </div>
        </SectionCard>

        <SectionCard title="Inventory Status">
          <div className="h-64 flex items-center justify-center">
            <Doughnut
              data={inventoryData}
              options={{ ...inventoryOptions, maintainAspectRatio: false }}
            />
          </div>
        </SectionCard>
      </div>
    </div>
  );
};

export default Dashboard;

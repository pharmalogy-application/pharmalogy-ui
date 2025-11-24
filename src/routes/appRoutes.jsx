import { HiShoppingBag } from "react-icons/hi";
import {
  HiHome,
  HiInformationCircle,
  HiCreditCard,
  HiUsers,
  HiCog6Tooth,
} from "react-icons/hi2";
import { Dashboard, Users, Settings, Products } from "../pages";
import AllBills from "../pages/Billing";
import CreateBill from "../pages/Billing/CreateBill";
import AddProductPage from "../pages/Products/components/AddProductFormPage";
import AllPurchases from "../pages/Purchases/AllPurchases";
import AddPurchasePage from "../pages/Purchases/AddPurchase";
import SessionGuard from "../components/SessionGuard/SessionGuard";

const appRoutes = [
  { path: "/", label: "Dashboard", icon: HiHome, element: <Dashboard /> },
  {
    path: "/inventory",
    label: "Inventory",
    icon: HiInformationCircle,
    element: (
      <SessionGuard>
        <AddProductPage />,
      </SessionGuard>
    ),
  },
  {
    path: "/inventory/all",
    label: "All Products",
    icon: HiInformationCircle,
    element: (
      <SessionGuard>
        <Products />
      </SessionGuard>
    ),
    hidden: true,
  },
  {
    path: "/purchases",
    label: "Purchases",
    icon: HiShoppingBag,
    element: (
      <SessionGuard>
        <AddPurchasePage />,
      </SessionGuard>
    ),
  },
  {
    path: "/purchases/all",
    label: "All Purchases",
    icon: HiShoppingBag,
    element: (
      <SessionGuard>
        <AllPurchases />
      </SessionGuard>
    ),
    hidden: true,
  },
  {
    path: "/billing",
    label: "Billing",
    icon: HiCreditCard,
    element: (
      <SessionGuard>
        <CreateBill />
      </SessionGuard>
    ),
  },
  {
    path: "/billing/all-bills",
    label: "All Bills",
    icon: HiCreditCard,
    element: (
      <SessionGuard>
        <AllBills />
      </SessionGuard>
    ),
    hidden: true,
  },
  { path: "/users", label: "Users", icon: HiUsers, element: <Users /> },
  {
    path: "/settings",
    label: "Settings",
    icon: HiCog6Tooth,
    element: (
      <SessionGuard>
        <Settings />
      </SessionGuard>
    ),
  },
];

export default appRoutes;

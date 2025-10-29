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

const appRoutes = [
  { path: "/", label: "Dashboard", icon: HiHome, element: <Dashboard /> },
  {
    path: "/inventory",
    label: "Inventory",
    icon: HiInformationCircle,
    element: <AddProductPage />,
  },
  {
    path: "/inventory/all",
    label: "All Products",
    icon: HiInformationCircle,
    element: <Products />,
    hidden: true,
  },
  {
    path: "/purchases",
    label: "Purchases",
    icon: HiShoppingBag,
    element: <AddPurchasePage />,
  },
  {
    path: "/purchases/all",
    label: "All Purchases",
    icon: HiShoppingBag,
    element: <AllPurchases />,
    hidden: true,
  },
  {
    path: "/billing",
    label: "Billing",
    icon: HiCreditCard,
    element: <CreateBill />,
  },
  {
    path: "/billing/all-bills",
    label: "All Bills",
    icon: HiCreditCard,
    element: <AllBills />,
    hidden: true,
  },
  { path: "/users", label: "Users", icon: HiUsers, element: <Users /> },
  {
    path: "/settings",
    label: "Settings",
    icon: HiCog6Tooth,
    element: <Settings />,
  },
];

export default appRoutes;

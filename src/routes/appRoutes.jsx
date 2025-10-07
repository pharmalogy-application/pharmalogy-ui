import { HiShoppingBag } from "react-icons/hi";
import {
  Dashboard,
  Products,
  Billing,
  Users,
  Settings,
  AllPurchases,
} from "../pages";
import {
  HiHome,
  HiInformationCircle,
  HiCreditCard,
  HiUsers,
  HiCog6Tooth,
} from "react-icons/hi2";

const appRoutes = [
  { path: "/", label: "Dashboard", icon: HiHome, element: <Dashboard /> },
  {
    path: "/inventory",
    label: "Inventory",
    icon: HiInformationCircle,
    element: <Products />,
  },
  {
    path: "/purchases",
    label: "Purchases",
    icon: HiShoppingBag,
    element: <AllPurchases />,
  },
  {
    path: "/billing",
    label: "Billing",
    icon: HiCreditCard,
    element: <Billing />,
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

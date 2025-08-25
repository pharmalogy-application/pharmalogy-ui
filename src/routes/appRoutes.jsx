import { Dashboard, Products, Billing, Users, Settings } from "../pages";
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
    path: "/products",
    label: "Products",
    icon: HiInformationCircle,
    element: <Products />,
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

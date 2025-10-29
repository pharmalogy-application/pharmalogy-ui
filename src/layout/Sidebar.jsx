import { NavLink } from "react-router-dom";
import appRoutes from "../routes/appRoutes";

const Sidebar = () => {
  return (
    <aside className="w-64 bg-sidebar border-r border-brand-100 p-4 flex flex-col">
      <h1 className="text-xl font-extrabold mb-6">
        <span className="bg-brand-500 bg-clip-text text-transparent">
          Pharmalogy
        </span>
      </h1>
      <div className="mb-4 px-3 py-2 rounded-lg bg-brand-50 text-brand-700 text-sm">
        Menu
      </div>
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
              <span className="font-medium">{label}</span>
            </NavLink>
          ))}
      </nav>
      <div className="mt-auto pt-6 text-xs text-gray-400">v1.0</div>
    </aside>
  );
};

export default Sidebar;

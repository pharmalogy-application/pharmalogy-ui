// src/main.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Provider } from "react-redux";
import "./index.css";
import appRoutes from "./routes/appRoutes";
import MainLayout from "./layout/MainLayout";
import { store } from "./store";

import ProtectedRoute from "./routes/ProtectedRoute";
import Login from "./pages/Login/Login";
import { Signup } from "./pages";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Protected routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<MainLayout />}>
              {appRoutes.map(({ path, element }) => (
                <Route
                  key={path}
                  index={path === "/"}
                  path={path}
                  element={element}
                />
              ))}
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);

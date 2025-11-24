import { useState, useEffect } from "react";

import { createRoot } from "react-dom/client";

const alertStyles = {
  success: "bg-green-500/90 text-white",
  error: "bg-red-500/90 text-white",
  blue: "bg-blue-500/90 text-white",
  warning: "bg-yellow-400/90 text-black",
};

// Global handler to trigger pings
let addPing;

const PingContainer = () => {
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    addPing = (type, message) => {
      const id = Date.now() + Math.random();
      setAlerts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => {
        setAlerts((prev) => prev.filter((alert) => alert.id !== id));
      }, 2500);
    };
  }, []);

  return (
    <div className="fixed bottom-5 left-1/2 transform -translate-x-1/2 z-[9999] space-y-2 pointer-events-none">
      {alerts.map(({ id, type, message }) => (
        <div
          key={id}
          className={`px-4 py-2 rounded-md shadow-md backdrop-blur text-sm font-medium animate-fade-slide-up transition-all duration-300 ${alertStyles[type]}`}
        >
          {message}
        </div>
      ))}
    </div>
  );
};

// Mount container once
const containerId = "ping-alert-container";
if (!document.getElementById(containerId)) {
  const el = document.createElement("div");
  el.id = containerId;
  document.body.appendChild(el);
  createRoot(el).render(<PingContainer />);
}

// Ping API
const ping = {
  success: (msg) => addPing?.("success", msg),
  error: (msg) => addPing?.("error", msg),
  blue: (msg) => addPing?.("blue", msg),
  warning: (msg) => addPing?.("warning", msg),
};

export default ping;

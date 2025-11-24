import React, { useEffect, useState } from "react";
import axios from "../../api/axiosInstance";
import { useDispatch } from "react-redux";
import { logout } from "../../store";
import { useNavigate } from "react-router-dom";

const SessionGuard = ({ children }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      try {
        await axios.get("/api/auth/check-session");
      } catch (err) {
        if (err.response?.status === 401) {
          dispatch(logout());
          navigate("/login");
        }
      } finally {
        setChecking(false);
      }
    };

    checkSession();
  }, [dispatch, navigate]);

  if (checking)
    return <div className="p-8 text-center">Checking session...</div>;

  return children;
};

export default SessionGuard;

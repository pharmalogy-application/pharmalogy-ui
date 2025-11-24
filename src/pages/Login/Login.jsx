import React, { useState } from "react";
import axios from "../../api/axiosInstance";
import { useDispatch } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { setUser } from "../../store";
import { useIconBrand } from "../../assets";
import { ping } from "../../components";

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await axios.post("/api/auth/login", {
        identifier,
        password,
      });

      if (response.status === 200) {
        const userData = response.data.user;
        localStorage.setItem("logInUserDetails", JSON.stringify(userData));
        dispatch(setUser(userData));
        navigate("/");
        ping.success("Logged in Successfully");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-500 text-black">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-10 border border-gray-200">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <img
            src={useIconBrand}
            alt="logoBrandFull"
            className="w-12 h-12 mb-3"
          />
          <h2 className="text-2xl font-bold text-gray-800 tracking-tight text-center">
            Welcome Back to <span className="text-brand-600">Pharmalogy</span>
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">
              Email or Username
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              placeholder="Enter email or username"
              className="w-full p-3 rounded-lg border border-gray-300 focus:border-brand-500 placeholder:text-gray-400 outline-none"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">
              Password
            </label>
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter password"
              className="w-full p-3 rounded-lg border border-gray-300 focus:border-brand-500 placeholder:text-gray-400 outline-none"
            />
            {/* Show password toggle */}
            <div className="flex items-center mt-2">
              <input
                id="showPassword"
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
                className="mr-2 cursor-pointer"
              />
              <label
                htmlFor="showPassword"
                className="text-sm text-gray-700 cursor-pointer select-none"
              >
                Show password
              </label>
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg bg-brand-500 text-white font-semibold hover:bg-brand-600 transition-all duration-150 disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-600 mt-6">
          Don’t have an account?{" "}
          <Link to="/signup" className="text-brand-600 hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;

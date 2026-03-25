import axios from "axios";
import { UNSAFE_createBrowserHistory } from "react-router-dom";
import { logout, store } from "../store";
import { ping } from "../components";
export const history = UNSAFE_createBrowserHistory();

const instance = axios.create({
  baseURL: "https://pharmacy-inventory-io79.onrender.com",
  withCredentials: true,
});

instance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.setItem(
        "billing_draft_force_saved",
        localStorage.getItem("billing_draft")
      );
      ping.error(
        "Session expired. Your work is auto-saved. Please login again."
      );
      store.dispatch(logout());
      history.push("/login");
    }

    return Promise.reject(error);
  }
);

export default instance;

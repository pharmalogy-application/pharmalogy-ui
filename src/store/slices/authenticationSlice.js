import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  logInUserDetails:
    JSON.parse(localStorage.getItem("logInUserDetails")) || null,
  isAuthenticated: !!localStorage.getItem("logInUserDetails"),
};

const authenticationSlice = createSlice({
  name: "authentication",
  initialState,
  reducers: {
    setUser: (state, action) => {
      state.logInUserDetails = action.payload;
      state.isAuthenticated = true;
      // ✅ save entire user object in localStorage
      localStorage.setItem("logInUserDetails", JSON.stringify(action.payload));
    },
    logout: (state) => {
      state.logInUserDetails = null;
      state.isAuthenticated = false;
      localStorage.removeItem("logInUserDetails");
    },
  },
});

export const { setUser, logout } = authenticationSlice.actions;
export default authenticationSlice.reducer;

import { configureStore } from "@reduxjs/toolkit";
import uiReducer from "./slices/uiSlice";
import authenticationReducer from "./slices/authenticationSlice";

export const store = configureStore({
  reducer: {
    ui: uiReducer,
    authentication: authenticationReducer,
  },
});

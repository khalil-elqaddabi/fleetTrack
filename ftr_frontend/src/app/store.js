import { configureStore } from "@reduxjs/toolkit";
import uiReducer from "../features/ui/uiSlice";

export const createAppStore = (preloadedState) =>
  configureStore({ reducer: { ui: uiReducer }, preloadedState });

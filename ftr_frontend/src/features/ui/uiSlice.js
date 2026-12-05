import { createSlice } from "@reduxjs/toolkit";

const validDensities = new Set(["comfortable", "compact"]);

const uiSlice = createSlice({
  name: "ui",
  initialState: { tableDensity: "comfortable", compactNavigation: false },
  reducers: {
    setTableDensity(state, action) {
      if (validDensities.has(action.payload)) state.tableDensity = action.payload;
    },
    setCompactNavigation(state, action) {
      state.compactNavigation = Boolean(action.payload);
    },
  },
});

export const { setTableDensity, setCompactNavigation } = uiSlice.actions;
export const selectTableDensity = (state) => state.ui.tableDensity;
export default uiSlice.reducer;

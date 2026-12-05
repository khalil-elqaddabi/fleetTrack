import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { createAppQueryClient } from "../app/queryClient";
import { createAppStore } from "../app/store";
import AppProviders from "../app/AppProviders";

export function createTestStore(preloadedState) {
  return createAppStore(preloadedState);
}

export function createTestQueryClient() {
  return createAppQueryClient();
}

export function renderWithProviders(ui, { route = "/", store = createTestStore(), queryClient = createTestQueryClient() } = {}) {
  const result = render(
    <AppProviders store={store} queryClient={queryClient}>
      <MemoryRouter initialEntries={[route]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>{ui}</MemoryRouter>
    </AppProviders>,
  );
  return { ...result, store, queryClient };
}


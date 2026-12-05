import { Provider } from "react-redux";
import { QueryClientProvider } from "@tanstack/react-query";
import { createAppStore } from "./store";
import { createAppQueryClient } from "./queryClient";

const defaultStore = createAppStore();
const defaultQueryClient = createAppQueryClient();

export default function AppProviders({ children, store = defaultStore, queryClient = defaultQueryClient }) {
  return <Provider store={store}><QueryClientProvider client={queryClient}>{children}</QueryClientProvider></Provider>;
}

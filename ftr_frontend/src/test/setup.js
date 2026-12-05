import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { server } from "./server";
import { setActiveSessionScope } from "../app/sessionScope";

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  setActiveSessionScope(null);
  vi.useRealTimers();
});
afterAll(() => server.close());

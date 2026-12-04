// Shared setup for the API client tests (not a test file itself).
// Deterministic: fetch is replaced by a mock, so no real network is used.
// vitest.config.ts restores stubbed globals and env vars after each test.

import { vi, type Mock } from "vitest";

export const API = "http://api.test/api";

// Replace the global fetch with a mock and return it.
export function stubFetch(): Mock<typeof fetch> {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

// USE_MOCK and API_BASE are read when client.ts loads, so set the env first,
// then load a fresh copy of the module.
export async function loadClient(useMock: "true" | "false" = "false") {
  vi.resetModules();
  vi.stubEnv("VITE_USE_MOCK", useMock);
  vi.stubEnv("VITE_API_BASE", API);
  return (await import("./client")).api;
}

export function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
    ...init,
  });
}

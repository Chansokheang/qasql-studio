// Tests for the API client's requests and error handling.
// Deterministic: fetch is stubbed, no real network; mock-mode tests use a fake clock.
// Skipped tests describe behaviour today's code doesn't have yet; each names the
// QA finding (F…) in docs/bots/agent-mx8jemfngtn/report.md. Un-skip once it's fixed.

import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";

const API = "http://api.test/api";

let fetchMock: Mock<typeof fetch>;

// USE_MOCK and API_BASE are read when client.ts loads, so set the env first,
// then load a fresh copy of the module.
async function loadClient(useMock: "true" | "false" = "false") {
  vi.resetModules();
  vi.stubEnv("VITE_USE_MOCK", useMock);
  vi.stubEnv("VITE_API_BASE", API);
  return (await import("./client")).api;
}

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
    ...init,
  });
}

beforeEach(() => {
  fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("api client, real backend mode", () => {
  it("calls the backend URL and returns the parsed JSON", async () => {
    const api = await loadClient();
    const projects = [
      { id: 1, name: "Shop", db_type: "sqlite", is_setup_complete: true, tables_count: 3 },
    ];
    fetchMock.mockResolvedValue(jsonResponse(projects));

    await expect(api.listProjects()).resolves.toEqual(projects);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(`${API}/projects`);
  });

  it("sends POST bodies as JSON", async () => {
    const api = await loadClient();
    fetchMock.mockResolvedValue(jsonResponse({ columns: [], rows: [] }));

    await api.execute(7, "SELECT 1", 10);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API}/projects/7/execute`);
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ sql: "SELECT 1", limit: 10 });
  });

  it("encodes table names in the URL", async () => {
    const api = await loadClient();
    fetchMock.mockResolvedValue(jsonResponse({}));

    await api.getTableDetail(1, "order items");

    expect(fetchMock.mock.calls[0][0]).toBe(`${API}/projects/1/tables/order%20items`);
  });

  it("turns a network failure into a plain-words message", async () => {
    const api = await loadClient();
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(api.listProjects()).rejects.toThrow(
      "Can't reach the server. Check that it is running and try again.",
    );
  });

  it("puts the HTTP status in the error when the server answers with an error", async () => {
    const api = await loadClient();
    fetchMock.mockResolvedValue(
      new Response('{"detail":"Not implemented (scaffold)"}', {
        status: 501,
        statusText: "Not Implemented",
      }),
    );

    await expect(api.getProject(1)).rejects.toThrow(/^501 Not Implemented/);
  });

  it.skip("F8: keeps the original network error as the cause", async () => {
    const api = await loadClient();
    const original = new TypeError("Failed to fetch");
    fetchMock.mockRejectedValue(original);

    const err = await api.listProjects().catch((e: unknown) => e);

    expect((err as { cause?: unknown }).cause).toBe(original);
  });

  it.skip("F7: shows the server's own message, not raw JSON", async () => {
    const api = await loadClient();
    fetchMock.mockResolvedValue(
      new Response('{"detail":"Not implemented (scaffold)"}', {
        status: 501,
        statusText: "Not Implemented",
        headers: { "Content-Type": "application/json" },
      }),
    );

    const err = (await api.getProject(1).catch((e: unknown) => e)) as Error;

    expect(err.message).toContain("Not implemented (scaffold)");
    expect(err.message).not.toContain('{"detail"');
  });

  it.skip("F6: an empty reply (204 No Content) does not crash", async () => {
    const api = await loadClient();
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(api.deleteSession("s1")).resolves.toBeUndefined();
  });

  it.skip("F6: a reply that isn't JSON gives a clear message, not a parse error", async () => {
    const api = await loadClient();
    fetchMock.mockResolvedValue(
      new Response("<!doctype html><html></html>", {
        status: 200,
        headers: { "Content-Type": "text/html" },
      }),
    );

    const err = (await api.listProjects().catch((e: unknown) => e)) as Error;

    expect(err).toBeInstanceOf(Error);
    expect(err.message).not.toMatch(/Unexpected token|is not valid JSON/);
  });
});

describe("api client, mock mode", () => {
  it("answers from the built-in sample data and never calls the network", async () => {
    vi.useFakeTimers();
    const api = await loadClient("true");

    const pending = api.listProjects();
    await vi.advanceTimersByTimeAsync(1000);
    const projects = await pending;

    expect(api.usingMock).toBe(true);
    expect(projects.map((p) => p.name)).toEqual(["Chinook (sample)"]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

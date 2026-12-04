// Tests for the API client's requests, network failures and mock mode.
// Error-message and reply-body tests live in client.*.test.ts next to this file.

import { afterEach, describe, expect, it, vi } from "vitest";
import { API, jsonResponse, loadClient, stubFetch } from "./client.testkit";

afterEach(() => {
  vi.useRealTimers();
});

describe("api client, real backend mode", () => {
  it("calls the backend URL and returns the parsed JSON", async () => {
    const fetchMock = stubFetch();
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
    const fetchMock = stubFetch();
    const api = await loadClient();
    fetchMock.mockResolvedValue(jsonResponse({ columns: [], rows: [] }));

    await api.execute(7, "SELECT 1", 10);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API}/projects/7/execute`);
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ sql: "SELECT 1", limit: 10 });
  });

  it("encodes table names in the URL", async () => {
    const fetchMock = stubFetch();
    const api = await loadClient();
    fetchMock.mockResolvedValue(jsonResponse({}));

    await api.getTableDetail(1, "order items");

    expect(fetchMock.mock.calls[0][0]).toBe(`${API}/projects/1/tables/order%20items`);
  });

  it("turns a network failure into a plain-words message", async () => {
    const fetchMock = stubFetch();
    const api = await loadClient();
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(api.listProjects()).rejects.toThrow(
      "Can't reach the server. Check that it is running and try again.",
    );
  });

  it("shows the server's own message when it answers with an error", async () => {
    const fetchMock = stubFetch();
    const api = await loadClient();
    fetchMock.mockResolvedValue(
      new Response('{"detail":"Not implemented (scaffold)"}', {
        status: 501,
        statusText: "Not Implemented",
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(api.getProject(1)).rejects.toThrow(/^Not implemented \(scaffold\)$/);
  });
});

describe("api client, mock mode", () => {
  it("answers from the built-in sample data and never calls the network", async () => {
    const fetchMock = stubFetch();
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

// Tests for the in-memory mock backend (the app's default data source).
// The mock waits on setTimeout, so these run on a fake clock: fast and deterministic.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type MockModule = typeof import("./mock");

// Each test gets a fresh copy, so projects or chats added by one test don't leak.
async function loadMock(): Promise<MockModule> {
  vi.resetModules();
  return import("./mock");
}

// Runs a mock call to the end: attach the handlers first (so a rejection is never
// "unhandled"), then move the fake clock past the mock's delay.
async function settle<T>(promise: Promise<T>): Promise<T> {
  const outcome = promise.then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  );
  await vi.advanceTimersByTimeAsync(1000);
  const result = await outcome;
  if (!result.ok) throw result.error;
  return result.value;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("mock tables", () => {
  it("pages through a table's rows with limit and offset", async () => {
    const mock = await loadMock();

    const page = await settle(mock.getTableRows(1, "artists", 2, 1));

    expect(page).toEqual({
      columns: ["ArtistId", "Name"],
      rows: [
        [2, "Accept"],
        [3, "Aerosmith"],
      ],
    });
  });

  it("returns a table's details without its rows", async () => {
    const mock = await loadMock();

    const detail = await settle(mock.getTableDetail(1, "albums"));

    expect(detail.name).toBe("albums");
    expect(detail.foreign_keys).toEqual([
      { column: "ArtistId", references_table: "artists", references_column: "ArtistId" },
    ]);
    expect(detail).not.toHaveProperty("rows");
  });

  it("rejects an unknown table with a clear message", async () => {
    const mock = await loadMock();

    await expect(settle(mock.getTableDetail(1, "nope"))).rejects.toThrow("Table nope not found");
  });
});

describe("mock projects", () => {
  it("rejects an unknown project with a clear message", async () => {
    const mock = await loadMock();

    await expect(settle(mock.getProject(99))).rejects.toThrow("Project 99 not found");
  });

  it("creates a project that isn't set up yet, and setup completes it", async () => {
    const mock = await loadMock();

    const created = await settle(
      mock.createProject({ name: "Shop", db_type: "sqlite", db_uri: "/tmp/shop.db", llm_provider: "ollama" }),
    );
    expect(created).toMatchObject({ id: 2, name: "Shop", is_setup_complete: false, tables_count: 0 });

    const setup = await settle(mock.setupProject(created.id));
    expect(setup).toEqual({ tables_found: 5 });

    const projects = await settle(mock.listProjects());
    expect(projects.find((p) => p.id === 2)).toMatchObject({ is_setup_complete: true, tables_count: 5 });
  });
});

describe("mock chat", () => {
  it("titles a new chat from its first question, cut at 48 characters", async () => {
    const mock = await loadMock();
    const question = "Which customers spent the most money in every single country last year?";

    const session = await settle(mock.createSession(1, "   "));
    expect(session.title).toBe("New chat");

    const [userMsg, assistantMsg] = await settle(mock.sendChat(session.id, question));
    expect(userMsg).toMatchObject({ role: "user", text: question });
    expect(assistantMsg.role).toBe("assistant");
    expect(assistantMsg.query?.sql).toContain("SELECT");

    const reloaded = await settle(mock.getSession(session.id));
    expect(reloaded.title).toBe(`${question.slice(0, 48)}…`);
  });

  it("lists only the chats of the chosen database", async () => {
    const mock = await loadMock();
    await settle(mock.createSession(2, "Other database"));

    const forProject1 = await settle(mock.listSessions(1));

    expect(forProject1.length).toBeGreaterThan(0);
    expect(forProject1.every((s) => s.project_id === 1)).toBe(true);
  });
});

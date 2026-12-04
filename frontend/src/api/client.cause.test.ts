// QA finding F8: a network failure keeps the original error; a cancelled request
// is passed on unchanged instead of being reported as "can't reach the server".

import { describe, expect, it } from "vitest";
import { loadClient, stubFetch } from "./client.testkit";

describe("api client, network failure details (F8)", () => {
  it("keeps the original network error as the cause", async () => {
    const fetchMock = stubFetch();
    const api = await loadClient();
    const original = new TypeError("Failed to fetch");
    fetchMock.mockRejectedValue(original);

    const err = await api.listProjects().catch((e: unknown) => e);

    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toBe(
      "Can't reach the server. Check that it is running and try again.",
    );
    expect((err as { cause?: unknown }).cause).toBe(original);
  });

  it("passes a cancelled request's AbortError on unchanged", async () => {
    const fetchMock = stubFetch();
    const api = await loadClient();
    const aborted = new DOMException("The operation was aborted.", "AbortError");
    fetchMock.mockRejectedValue(aborted);

    await expect(api.listProjects()).rejects.toBe(aborted);
  });
});

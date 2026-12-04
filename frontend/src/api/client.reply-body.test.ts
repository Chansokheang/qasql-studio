// QA finding F6: an empty reply or a reply that isn't JSON doesn't crash with a
// raw parse error. The skipped test is the follow-up finding F21.

import { describe, expect, it } from "vitest";
import { loadClient, stubFetch } from "./client.testkit";

describe("api client, reply bodies (F6)", () => {
  it("an empty reply (204 No Content) does not crash", async () => {
    const fetchMock = stubFetch();
    const api = await loadClient();
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(api.deleteSession("s1")).resolves.toBeUndefined();
  });

  it("a reply that isn't JSON gives a clear message, not a parse error", async () => {
    const fetchMock = stubFetch();
    const api = await loadClient();
    fetchMock.mockResolvedValue(
      new Response("<!doctype html><html></html>", {
        status: 200,
        headers: { "Content-Type": "text/html" },
      }),
    );

    const err = (await api.listProjects().catch((e: unknown) => e)) as Error;

    expect(err).toBeInstanceOf(Error);
    expect(err.message).toBe("The server sent a reply the app couldn't read.");
  });

  it.skip("F21: an empty reply where data is expected is an error, not undefined", async () => {
    const fetchMock = stubFetch();
    const api = await loadClient();
    fetchMock.mockResolvedValue(new Response("", { status: 200 }));

    await expect(api.listProjects()).rejects.toThrow();
  });
});

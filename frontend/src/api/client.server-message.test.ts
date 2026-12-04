// QA finding F7: when the server answers with an error, the user sees its own
// message (FastAPI's {"detail": "..."}) or a plain sentence, never raw JSON.

import { describe, expect, it } from "vitest";
import { loadClient, stubFetch } from "./client.testkit";

async function errorFor(response: Response): Promise<Error> {
  const fetchMock = stubFetch();
  const api = await loadClient();
  fetchMock.mockResolvedValue(response);
  return (await api.getProject(1).catch((e: unknown) => e)) as Error;
}

describe("api client, server error messages (F7)", () => {
  it("shows the server's message, not raw JSON", async () => {
    const err = await errorFor(
      new Response('{"detail":"Not implemented (scaffold)"}', {
        status: 501,
        statusText: "Not Implemented",
        headers: { "Content-Type": "application/json" },
      }),
    );

    expect(err.message).toBe("Not implemented (scaffold)");
    expect(err.message).not.toContain('{"detail"');
  });

  it("falls back to a plain sentence for a server problem without a message", async () => {
    const err = await errorFor(
      new Response("<html>Bad Gateway</html>", { status: 502, statusText: "Bad Gateway" }),
    );

    expect(err.message).toBe("The server ran into a problem. Please try again.");
  });

  it("falls back to the error number for other failed requests", async () => {
    const err = await errorFor(new Response("", { status: 404, statusText: "Not Found" }));

    expect(err.message).toBe("The request failed (error 404).");
  });
});

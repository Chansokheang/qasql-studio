// Typed API client. Calls the Studio backend, or the in-memory mock when
// VITE_USE_MOCK is not "false" (default: mock on, so the UI runs standalone).

import type {
  ChatMessage,
  ChatSession,
  ExecuteResult,
  Project,
  ProjectCreate,
  QueryResult,
  SetupResult,
  TableDetail,
  TreeData,
} from "../types";
import * as mock from "./mock";

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://127.0.0.1:8500/api";
export const USE_MOCK = (import.meta.env.VITE_USE_MOCK ?? "true") !== "false";

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...init,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    // Keep the original error as `cause` (the ES2020 lib has no ErrorOptions type).
    throw Object.assign(
      new Error("Can't reach the server. Check that it is running and try again."),
      { cause: err },
    );
  }
  let text: string;
  try {
    text = await res.text();
  } catch (err) {
    // A failed read matters when the call succeeded; for an error reply we have the status anyway.
    if (res.ok) {
      throw Object.assign(new Error("The server's reply couldn't be read. Please try again."), {
        cause: err,
      });
    }
    text = "";
  }
  if (!res.ok) {
    // Prefer the server's own message (FastAPI sends {"detail": "..."}).
    let detail = "";
    try {
      const body = JSON.parse(text);
      if (typeof body?.detail === "string") detail = body.detail;
      else if (typeof body?.message === "string") detail = body.message;
    } catch {
      /* not JSON: fall back to the plain sentence below */
    }
    throw new Error(
      detail ||
        (res.status >= 500
          ? "The server ran into a problem. Please try again."
          : `The request failed (error ${res.status}).`),
    );
  }
  if (res.status === 204 || !text.trim()) {
    // Only a delete is expected to reply with nothing; anywhere else the page needs data.
    if (init?.method === "DELETE") return undefined as T;
    throw new Error("The server sent an empty reply. Please try again.");
  }
  try {
    return JSON.parse(text) as T;
  } catch (err) {
    throw Object.assign(new Error("The server sent a reply the app couldn't read."), {
      cause: err,
    });
  }
}

export const api = {
  usingMock: USE_MOCK,

  listProjects(): Promise<Project[]> {
    return USE_MOCK ? mock.listProjects() : http("/projects");
  },

  getProject(id: number): Promise<Project> {
    return USE_MOCK ? mock.getProject(id) : http(`/projects/${id}`);
  },

  createProject(body: ProjectCreate): Promise<Project> {
    return USE_MOCK
      ? mock.createProject(body)
      : http("/projects", { method: "POST", body: JSON.stringify(body) });
  },

  setupProject(id: number): Promise<SetupResult> {
    return USE_MOCK ? mock.setupProject(id) : http(`/projects/${id}/setup`, { method: "POST" });
  },

  getTree(id: number): Promise<TreeData> {
    return USE_MOCK ? mock.getTree(id) : http(`/projects/${id}/tree`);
  },

  getTableDetail(id: number, table: string): Promise<TableDetail> {
    return USE_MOCK
      ? mock.getTableDetail(id, table)
      : http(`/projects/${id}/tables/${encodeURIComponent(table)}`);
  },

  getTableRows(id: number, table: string, limit = 50, offset = 0): Promise<ExecuteResult> {
    return USE_MOCK
      ? mock.getTableRows(id, table, limit, offset)
      : http(
          `/projects/${id}/tables/${encodeURIComponent(table)}/rows?limit=${limit}&offset=${offset}`,
        );
  },

  query(id: number, question: string, hint?: string): Promise<QueryResult> {
    return USE_MOCK
      ? mock.query(id, question, hint)
      : http(`/projects/${id}/query`, {
          method: "POST",
          body: JSON.stringify({ question, hint: hint || null }),
        });
  },

  execute(id: number, sql: string, limit = 200): Promise<ExecuteResult> {
    return USE_MOCK
      ? mock.execute(id, sql, limit)
      : http(`/projects/${id}/execute`, {
          method: "POST",
          body: JSON.stringify({ sql, limit }),
        });
  },

  // --- Chat -----------------------------------------------------------------

  listSessions(projectId?: number): Promise<ChatSession[]> {
    if (USE_MOCK) return mock.listSessions(projectId);
    const qs = projectId == null ? "" : `?project_id=${projectId}`;
    return http(`/chat/sessions${qs}`);
  },

  getSession(sessionId: string): Promise<ChatSession> {
    return USE_MOCK ? mock.getSession(sessionId) : http(`/chat/sessions/${sessionId}`);
  },

  createSession(projectId: number, title: string): Promise<ChatSession> {
    return USE_MOCK
      ? mock.createSession(projectId, title)
      : http("/chat/sessions", {
          method: "POST",
          body: JSON.stringify({ project_id: projectId, title }),
        });
  },

  deleteSession(sessionId: string): Promise<void> {
    return USE_MOCK
      ? mock.deleteSession(sessionId)
      : http(`/chat/sessions/${sessionId}`, { method: "DELETE" });
  },

  getMessages(sessionId: string): Promise<ChatMessage[]> {
    return USE_MOCK ? mock.getMessages(sessionId) : http(`/chat/sessions/${sessionId}/messages`);
  },

  sendChat(sessionId: string, question: string, hint?: string): Promise<ChatMessage[]> {
    return USE_MOCK
      ? mock.sendChat(sessionId, question, hint)
      : http(`/chat/sessions/${sessionId}/messages`, {
          method: "POST",
          body: JSON.stringify({ question, hint: hint || null }),
        });
  },

  runChatSql(sessionId: string, messageId: string, sql: string): Promise<ExecuteResult> {
    return USE_MOCK
      ? mock.runChatSql(sessionId, messageId, sql)
      : http(`/chat/sessions/${sessionId}/messages/${messageId}/run`, {
          method: "POST",
          body: JSON.stringify({ sql }),
        });
  },
};

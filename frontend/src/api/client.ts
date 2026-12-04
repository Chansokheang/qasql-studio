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
  } catch {
    throw new Error("Can't reach the server. Check that it is running and try again.");
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${res.status} ${res.statusText}${text ? ` — ${text}` : ""}`);
  }
  return (await res.json()) as T;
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

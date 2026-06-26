// In-memory mock backend so the UI runs before the real backend exists.
// Sample data is a small Chinook-style music store. Enabled by default
// (VITE_USE_MOCK !== "false"). Replace by wiring the real endpoints.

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

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

interface MockTable extends TableDetail {
  rows: unknown[][];
}

const tables: Record<string, MockTable> = {
  artists: {
    name: "artists",
    row_count: 3,
    primary_keys: ["ArtistId"],
    foreign_keys: [],
    indexes: [{ name: "PK_artists", columns: ["ArtistId"], unique: true }],
    columns: [
      { name: "ArtistId", type: "INTEGER", nullable: false, is_primary_key: true },
      { name: "Name", type: "VARCHAR(120)", nullable: true },
    ],
    rows: [
      [1, "AC/DC"],
      [2, "Accept"],
      [3, "Aerosmith"],
    ],
  },
  albums: {
    name: "albums",
    row_count: 4,
    primary_keys: ["AlbumId"],
    foreign_keys: [
      { column: "ArtistId", references_table: "artists", references_column: "ArtistId" },
    ],
    indexes: [
      { name: "PK_albums", columns: ["AlbumId"], unique: true },
      { name: "IFK_albums_ArtistId", columns: ["ArtistId"], unique: false },
    ],
    columns: [
      { name: "AlbumId", type: "INTEGER", nullable: false, is_primary_key: true },
      { name: "Title", type: "VARCHAR(160)", nullable: false },
      { name: "ArtistId", type: "INTEGER", nullable: false, is_foreign_key: true },
    ],
    rows: [
      [1, "For Those About To Rock We Salute You", 1],
      [2, "Balls to the Wall", 2],
      [3, "Restless and Wild", 2],
      [4, "Big Ones", 3],
    ],
  },
  tracks: {
    name: "tracks",
    row_count: 5,
    primary_keys: ["TrackId"],
    foreign_keys: [
      { column: "AlbumId", references_table: "albums", references_column: "AlbumId" },
    ],
    indexes: [
      { name: "PK_tracks", columns: ["TrackId"], unique: true },
      { name: "IFK_tracks_AlbumId", columns: ["AlbumId"], unique: false },
    ],
    columns: [
      { name: "TrackId", type: "INTEGER", nullable: false, is_primary_key: true },
      { name: "Name", type: "VARCHAR(200)", nullable: false },
      { name: "AlbumId", type: "INTEGER", nullable: true, is_foreign_key: true },
      { name: "UnitPrice", type: "NUMERIC(10,2)", nullable: false },
      { name: "Milliseconds", type: "INTEGER", nullable: false },
    ],
    rows: [
      [1, "For Those About To Rock (We Salute You)", 1, 0.99, 343719],
      [2, "Balls to the Wall", 2, 0.99, 342562],
      [3, "Fast As a Shark", 3, 0.99, 230619],
      [4, "Restless and Wild", 3, 0.99, 252051],
      [5, "Walk On Water", 4, 0.99, 295680],
    ],
  },
  customers: {
    name: "customers",
    row_count: 3,
    primary_keys: ["CustomerId"],
    foreign_keys: [],
    indexes: [{ name: "PK_customers", columns: ["CustomerId"], unique: true }],
    columns: [
      { name: "CustomerId", type: "INTEGER", nullable: false, is_primary_key: true },
      { name: "FirstName", type: "VARCHAR(40)", nullable: false },
      { name: "LastName", type: "VARCHAR(20)", nullable: false },
      {
        name: "Country",
        type: "VARCHAR(40)",
        nullable: true,
        distinct_values: ["Brazil", "Germany", "Canada"],
      },
      { name: "Email", type: "VARCHAR(60)", nullable: false },
    ],
    rows: [
      [1, "Luís", "Gonçalves", "Brazil", "luis@example.com"],
      [2, "Leonie", "Köhler", "Germany", "leonie@example.com"],
      [3, "François", "Tremblay", "Canada", "francois@example.com"],
    ],
  },
  invoices: {
    name: "invoices",
    row_count: 4,
    primary_keys: ["InvoiceId"],
    foreign_keys: [
      { column: "CustomerId", references_table: "customers", references_column: "CustomerId" },
    ],
    indexes: [
      { name: "PK_invoices", columns: ["InvoiceId"], unique: true },
      { name: "IFK_invoices_CustomerId", columns: ["CustomerId"], unique: false },
    ],
    columns: [
      { name: "InvoiceId", type: "INTEGER", nullable: false, is_primary_key: true },
      { name: "CustomerId", type: "INTEGER", nullable: false, is_foreign_key: true },
      { name: "InvoiceDate", type: "DATETIME", nullable: false },
      { name: "Total", type: "NUMERIC(10,2)", nullable: false },
    ],
    rows: [
      [1, 2, "2021-01-01 00:00:00", 1.98],
      [2, 3, "2021-01-02 00:00:00", 3.96],
      [3, 1, "2021-01-03 00:00:00", 5.94],
      [4, 2, "2021-01-04 00:00:00", 8.91],
    ],
  },
};

const tree: TreeData = {
  tables: Object.keys(tables),
  views: ["v_customer_spend"],
  functions: ["fn_total_by_country"],
};

let projects: Project[] = [
  {
    id: 1,
    name: "Chinook (sample)",
    db_type: "sqlite",
    is_setup_complete: true,
    tables_count: Object.keys(tables).length,
  },
];
let nextId = 2;

export async function listProjects(): Promise<Project[]> {
  await delay();
  return [...projects];
}

export async function getProject(id: number): Promise<Project> {
  await delay();
  const p = projects.find((x) => x.id === id);
  if (!p) throw new Error(`Project ${id} not found`);
  return p;
}

export async function createProject(body: ProjectCreate): Promise<Project> {
  await delay();
  const project: Project = {
    id: nextId++,
    name: body.name,
    db_type: body.db_type,
    is_setup_complete: false,
    tables_count: 0,
  };
  projects = [...projects, project];
  return project;
}

export async function setupProject(id: number): Promise<SetupResult> {
  await delay(500);
  const p = projects.find((x) => x.id === id);
  if (p) {
    p.is_setup_complete = true;
    p.tables_count = Object.keys(tables).length;
  }
  return { tables_found: Object.keys(tables).length };
}

export async function getTree(_id: number): Promise<TreeData> {
  await delay();
  return tree;
}

export async function getTableDetail(_id: number, table: string): Promise<TableDetail> {
  await delay();
  const t = tables[table];
  if (!t) throw new Error(`Table ${table} not found`);
  const { rows, ...detail } = t;
  return detail;
}

export async function getTableRows(
  _id: number,
  table: string,
  limit = 50,
  offset = 0,
): Promise<ExecuteResult> {
  await delay();
  const t = tables[table];
  if (!t) throw new Error(`Table ${table} not found`);
  return {
    columns: t.columns.map((c) => c.name),
    rows: t.rows.slice(offset, offset + limit),
  };
}

export async function query(_id: number, question: string, hint?: string): Promise<QueryResult> {
  await delay(600);
  const sql =
    "SELECT ar.Name AS Artist, COUNT(al.AlbumId) AS Albums\n" +
    "FROM artists ar\n" +
    "JOIN albums al ON al.ArtistId = ar.ArtistId\n" +
    "GROUP BY ar.Name\n" +
    "ORDER BY Albums DESC;";
  return {
    question,
    hint: hint ?? null,
    sql,
    confidence: 0.86,
    reasoning:
      "(mock) Selected the focused_schema candidate: it joins artists to albums and aggregates, which best matches the question.",
    successful_candidates: 3,
    total_candidates: 3,
    candidates: [
      { candidate_id: 1, sql, strategy: "full_schema", success: true, execution_time_ms: 12.4 },
      { candidate_id: 2, sql, strategy: "minimal_profile", success: true, execution_time_ms: 9.1 },
      { candidate_id: 3, sql, strategy: "focused_schema", success: true, execution_time_ms: 8.7 },
    ],
  };
}

export async function execute(_id: number, sql: string, _limit = 200): Promise<ExecuteResult> {
  await delay();
  // Mock: ignore the SQL and return a small canned aggregation result.
  return {
    columns: ["Artist", "Albums"],
    rows: [
      ["Accept", 2],
      ["AC/DC", 1],
      ["Aerosmith", 1],
    ],
  };
}

// ---------------------------------------------------------------------------
// Chat — sessions are bound to a project; messages live per session.
// ---------------------------------------------------------------------------

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

let sessions: ChatSession[] = [
  {
    id: "seed-1",
    project_id: 1,
    title: "Top artists by albums",
    created_at: new Date().toISOString(),
  },
];

const messages: Record<string, ChatMessage[]> = { "seed-1": [] };

export async function listSessions(projectId?: number): Promise<ChatSession[]> {
  await delay(150);
  const all = [...sessions].sort((a, b) => b.created_at.localeCompare(a.created_at));
  return projectId == null ? all : all.filter((s) => s.project_id === projectId);
}

export async function getSession(id: string): Promise<ChatSession> {
  await delay(120);
  const s = sessions.find((x) => x.id === id);
  if (!s) throw new Error(`Session ${id} not found`);
  return s;
}

export async function createSession(projectId: number, title: string): Promise<ChatSession> {
  await delay(120);
  const session: ChatSession = {
    id: uid(),
    project_id: projectId,
    title: title.trim() || "New chat",
    created_at: new Date().toISOString(),
  };
  sessions = [session, ...sessions];
  messages[session.id] = [];
  return session;
}

export async function deleteSession(id: string): Promise<void> {
  await delay(120);
  sessions = sessions.filter((s) => s.id !== id);
  delete messages[id];
}

export async function getMessages(sessionId: string): Promise<ChatMessage[]> {
  await delay(120);
  return [...(messages[sessionId] ?? [])];
}

export async function sendChat(
  sessionId: string,
  question: string,
  hint?: string,
): Promise<ChatMessage[]> {
  const userMsg: ChatMessage = {
    id: uid(),
    role: "user",
    created_at: new Date().toISOString(),
    text: question,
  };
  (messages[sessionId] ??= []).push(userMsg);

  const result = await query(0, question, hint);
  const assistantMsg: ChatMessage = {
    id: uid(),
    role: "assistant",
    created_at: new Date().toISOString(),
    query: result,
    result: null,
  };
  messages[sessionId].push(assistantMsg);

  // Give untitled sessions a title from the first question.
  const session = sessions.find((s) => s.id === sessionId);
  if (session && (session.title === "New chat" || !session.title)) {
    session.title = question.length > 48 ? `${question.slice(0, 48)}…` : question;
  }

  return [userMsg, assistantMsg];
}

export async function runChatSql(
  sessionId: string,
  messageId: string,
  sql: string,
): Promise<ExecuteResult> {
  const rows = await execute(0, sql);
  const msg = (messages[sessionId] ?? []).find((m) => m.id === messageId);
  if (msg) msg.result = rows;
  return rows;
}

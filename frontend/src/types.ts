// Shared types — mirror the backend API contract (qasql-studio/backend/app).

export type DbType = "sqlite" | "postgresql";
// ollama = local; commercial = hosted vendor API (Claude/OpenAI/…);
// personal = self-hosted OpenAI-compatible endpoint (e.g. vLLM).
export type LlmProvider = "ollama" | "commercial" | "personal";

export interface ProjectCreate {
  name: string;
  db_type: DbType;
  db_uri: string;
  llm_provider: LlmProvider;
  llm_model?: string;
  llm_base_url?: string; // ollama / personal endpoint
  llm_api_key?: string; // commercial / personal
  llm_vendor?: string; // commercial: claude | openai | gemini
  instruction_prompt?: string; // system/instruction prompt
}

export interface Project {
  id: number;
  name: string;
  db_type: string;
  is_setup_complete: boolean;
  tables_count: number;
}

export interface SetupResult {
  tables_found: number;
}

// Sidebar tree (GET /projects/{id}/tree)
export interface TreeData {
  tables: string[];
  views: string[];
  functions: string[];
}

export interface ColumnInfo {
  name: string;
  type: string;
  nullable: boolean;
  default?: string | null;
  is_primary_key?: boolean;
  is_foreign_key?: boolean;
  distinct_values?: string[];
}

export interface ForeignKey {
  column: string;
  references_table: string;
  references_column: string;
}

export interface IndexInfo {
  name: string;
  columns: string[];
  unique: boolean;
}

// Table detail (GET /projects/{id}/tables/{table})
export interface TableDetail {
  name: string;
  columns: ColumnInfo[];
  primary_keys: string[];
  foreign_keys: ForeignKey[];
  indexes: IndexInfo[];
  row_count: number;
}

// Tabular results (rows endpoint and execute endpoint)
export interface ExecuteResult {
  columns: string[];
  rows: unknown[][];
}

export interface Candidate {
  candidate_id: number;
  sql: string;
  strategy: string;
  success: boolean;
  error?: string | null;
  execution_time_ms: number;
}

// NL->SQL result (POST /projects/{id}/query)
export interface QueryResult {
  sql: string;
  confidence: number;
  question: string;
  hint?: string | null;
  reasoning: string;
  candidates: Candidate[];
  successful_candidates: number;
  total_candidates: number;
}

// Chat — each session is bound to one project (database connection).
export interface ChatSession {
  id: string;
  project_id: number;
  title: string;
  created_at: string; // ISO timestamp
}

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  created_at: string;
  // user turn
  text?: string;
  // assistant turn — the generated SQL plus (once Run) its execution result
  query?: QueryResult;
  result?: ExecuteResult | null;
}

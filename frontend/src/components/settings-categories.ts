// Settings categories — shared by the sidebar (nav) and the Settings page.
export interface SettingsCategory {
  key: string;
  label: string;
}

export const SETTINGS_CATEGORIES: SettingsCategory[] = [
  { key: "general", label: "General" },
  { key: "llm", label: "Language model" },
  { key: "connections", label: "Connections" },
  { key: "appearance", label: "Appearance" },
  { key: "billing", label: "Subscription" },
];

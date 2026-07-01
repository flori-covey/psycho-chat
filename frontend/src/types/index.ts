export type User = {
  id: string;
  username: string;
  email: string;
  is_active: boolean;
  created_at: string;
};

export type Session = {
  id: string;
  user_id: string;
  title: string;
  skill_mode: string;
  model_config_json: {
    model_name: string;
    max_tokens: number;
    temperature: number;
  };
  is_archived: boolean;
  created_at: string;
  updated_at: string;
  message_count?: number;
};

export type Message = {
  id: string;
  session_id: string;
  role: "system" | "user" | "assistant";
  content: string;
  token_count?: number | null;
  metadata_json?: Record<string, unknown> | null;
  created_at: string;
};

export type SkillMode = {
  mode_name: string;
  display_name: string;
  description: string;
  is_active: boolean;
};

export type VrmAsset = {
  id: string;
  name: string;
  file_path: string;
  description: string;
  expressions_json: Array<Record<string, unknown>>;
  is_default: boolean;
  created_at: string;
};

export type LLMConfig = {
  api_base_url: string | null;
  model_name: string | null;
  max_tokens: number | null;
  temperature: number | null;
  has_api_key: boolean;
  uses_default: boolean;
};

export type LLMConfigUpdate = {
  api_base_url?: string;
  api_key?: string;
  model_name?: string;
  max_tokens?: number;
  temperature?: number;
};

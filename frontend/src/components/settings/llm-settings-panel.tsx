"use client";

import { useEffect, useState } from "react";

import { api } from "@/lib/api";
import type { LLMConfig, LLMConfigUpdate } from "@/types";

export function LLMSettingsPanel() {
  const [config, setConfig] = useState<LLMConfig | null>(null);
  const [form, setForm] = useState<LLMConfigUpdate>({});
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.getLLMConfig().then((c) => {
      setConfig(c);
      setForm({
        api_base_url: c.api_base_url ?? "",
        model_name: c.model_name ?? "",
        max_tokens: c.max_tokens ?? undefined,
        temperature: c.temperature ?? undefined,
      });
    }).catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setMessage("");
    try {
      const payload: LLMConfigUpdate = {};
      if (form.api_base_url !== undefined) payload.api_base_url = form.api_base_url;
      if (form.api_key) payload.api_key = form.api_key;
      if (form.model_name !== undefined) payload.model_name = form.model_name;
      if (form.max_tokens !== undefined) payload.max_tokens = form.max_tokens;
      if (form.temperature !== undefined) payload.temperature = form.temperature;

      const updated = await api.updateLLMConfig(payload);
      setConfig(updated);
      setForm((f) => ({ ...f, api_key: "" }));
      setMessage("保存成功");
    } catch {
      setMessage("保存失败");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    setMessage("");
    try {
      await api.resetLLMConfig();
      const fresh = await api.getLLMConfig();
      setConfig(fresh);
      setForm({
        api_base_url: fresh.api_base_url ?? "",
        model_name: fresh.model_name ?? "",
        max_tokens: fresh.max_tokens ?? undefined,
        temperature: fresh.temperature ?? undefined,
        api_key: "",
      });
      setMessage("已重置为默认配置");
    } catch {
      setMessage("重置失败");
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-slate-300">LLM 配置</h3>

      {config?.uses_default && (
        <p className="text-xs text-slate-500">当前使用服务器默认配置</p>
      )}

      <label className="flex flex-col gap-1">
        <span className="text-xs text-slate-400">API Base URL</span>
        <input
          className="rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-white placeholder-slate-600"
          value={form.api_base_url ?? ""}
          onChange={(e) => setForm((f) => ({ ...f, api_base_url: e.target.value }))}
          placeholder="https://api.example.com/v1"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-xs text-slate-400">
          API Key{config?.has_api_key ? " (已设置，留空不更新)" : ""}
        </span>
        <input
          type="password"
          className="rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-white placeholder-slate-600"
          value={form.api_key ?? ""}
          onChange={(e) => setForm((f) => ({ ...f, api_key: e.target.value }))}
          placeholder={config?.has_api_key ? "••••••••" : "sk-..."}
          autoComplete="new-password"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-xs text-slate-400">Model Name</span>
        <input
          className="rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-white placeholder-slate-600"
          value={form.model_name ?? ""}
          onChange={(e) => setForm((f) => ({ ...f, model_name: e.target.value }))}
          placeholder="Qwen/Qwen3-32B"
        />
      </label>

      <div className="flex gap-2">
        <label className="flex flex-1 flex-col gap-1">
          <span className="text-xs text-slate-400">Max Tokens</span>
          <input
            type="number"
            min={1}
            className="rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-white"
            value={form.max_tokens ?? ""}
            onChange={(e) => setForm((f) => ({ ...f, max_tokens: e.target.value ? Number(e.target.value) : undefined }))}
            placeholder="2048"
          />
        </label>
        <label className="flex flex-1 flex-col gap-1">
          <span className="text-xs text-slate-400">Temperature</span>
          <input
            type="number"
            min={0}
            max={2}
            step={0.1}
            className="rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-white"
            value={form.temperature ?? ""}
            onChange={(e) => setForm((f) => ({ ...f, temperature: e.target.value ? Number(e.target.value) : undefined }))}
            placeholder="0.7"
          />
        </label>
      </div>

      {message && (
        <p className={`text-xs ${message.includes("失败") ? "text-red-400" : "text-green-400"}`}>{message}</p>
      )}

      <div className="flex gap-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex-1 rounded bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {saving ? "保存中..." : "保存"}
        </button>
        <button
          onClick={handleReset}
          disabled={resetting}
          className="rounded border border-slate-700 px-3 py-1.5 text-sm text-slate-400 hover:text-white disabled:opacity-50"
        >
          重置
        </button>
      </div>
    </div>
  );
}

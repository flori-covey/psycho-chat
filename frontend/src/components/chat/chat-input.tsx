"use client";

import { FormEvent, useState } from "react";

export function ChatInput({ onSend, disabled }: { onSend: (content: string) => Promise<void>; disabled?: boolean }) {
  const [value, setValue] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const content = value.trim();
    if (!content || disabled) return;
    setValue("");
    await onSend(content);
  };

  return (
    <form onSubmit={handleSubmit} className="border-t border-slate-800 p-4">
      <div className="flex gap-3">
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="输入你的内容..."
          className="min-h-[96px] flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none"
        />
        <button
          type="submit"
          disabled={disabled}
          className="rounded-xl bg-emerald-600 px-5 py-3 font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
        >
          发送
        </button>
      </div>
    </form>
  );
}

"use client";

import type { Session } from "@/types";

export function ChatSidebar({
  sessions,
  currentSessionId,
  onCreateSession,
  onSelectSession,
}: {
  sessions: Session[];
  currentSessionId?: string;
  onCreateSession: () => void;
  onSelectSession: (session: Session) => void;
}) {
  return (
    <aside className="w-72 border-r border-slate-800 bg-slate-900 p-4">
      <button
        onClick={onCreateSession}
        className="mb-4 w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium hover:bg-blue-500"
      >
        新建会话
      </button>
      <div className="space-y-2">
        {sessions.map((session) => (
          <button
            key={session.id}
            onClick={() => onSelectSession(session)}
            className={`w-full rounded-lg px-4 py-3 text-left transition ${
              currentSessionId === session.id ? "bg-slate-800 text-white" : "bg-slate-950 text-slate-300 hover:bg-slate-800"
            }`}
          >
            <div className="truncate font-medium">{session.title}</div>
            <div className="mt-1 text-xs text-slate-500">{session.skill_mode}</div>
          </button>
        ))}
      </div>
    </aside>
  );
}

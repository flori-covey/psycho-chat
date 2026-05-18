"use client";

import type { Session, SkillMode } from "@/types";

export function SkillSelector({
  skills,
  currentSession,
}: {
  skills: SkillMode[];
  currentSession: Session | null;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-slate-400">Skill</span>
      <select
        value={currentSession?.skill_mode || "default"}
        disabled={!currentSession}
        className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
      >
        {skills.map((skill) => (
          <option key={skill.mode_name} value={skill.mode_name}>
            {skill.display_name}
          </option>
        ))}
      </select>
    </div>
  );
}

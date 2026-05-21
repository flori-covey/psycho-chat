"use client";

import { useState } from "react";

import type { Session, SkillMode } from "@/types";

export function SkillSelector({
  skills,
  currentSession,
  onSkillChange,
}: {
  skills: SkillMode[];
  currentSession: Session | null;
  onSkillChange?: (mode: string) => Promise<void>;
}) {
  const [updating, setUpdating] = useState(false);

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const mode = e.target.value;
    if (!onSkillChange || mode === currentSession?.skill_mode) return;

    setUpdating(true);
    try {
      await onSkillChange(mode);
    } catch (err) {
      console.error("切换 skill mode 失败:", err);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-slate-400">Skill</span>
      <select
        value={currentSession?.skill_mode || "default"}
        onChange={handleChange}
        disabled={!currentSession || updating}
        className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-50"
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

"use client";

import type { VrmAsset } from "@/types";

export function VrmSelector({
  assets,
  activeAsset,
  onSelect,
}: {
  assets: VrmAsset[];
  activeAsset: VrmAsset | null;
  onSelect: (asset: VrmAsset) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-medium text-slate-400">VRM 模型</span>
      <select
        value={activeAsset?.id || ""}
        onChange={(e) => {
          const asset = assets.find((a) => a.id === e.target.value);
          if (asset) onSelect(asset);
        }}
        className="rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-white"
      >
        {assets.map((asset) => (
          <option key={asset.id} value={asset.id}>
            {asset.name}
          </option>
        ))}
      </select>
    </div>
  );
}

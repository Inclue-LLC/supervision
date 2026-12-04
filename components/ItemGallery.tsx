"use client";

import { useState } from "react";
import { StageType, AuthorStatus, STAGE_TYPES, STAGE_TYPE_LABELS } from "@/lib/types";

type Stage = { stageType: StageType; satoStatus: string; authorStatus: AuthorStatus; fileUrl: string | null };
type Character = { id: string; name: string; requiresAuthorReview: boolean };
type Licensee = { id: string; name: string };
type Product = {
  id: string;
  name: string;
  theme: string | null;
  character: Character;
  licensee: Licensee | null;
  isCompleted: boolean;
  stages: Stage[];
  updatedAt: string;
};

const SATO_STATUS_LABELS: Record<string, string> = {
  PENDING: "未開始",
  IN_REVIEW: "作家に監修依頼済み",
  REVISION_NEEDED: "差し戻し",
  APPROVED: "校了",
};

const SATO_STATUS_COLORS: Record<string, string> = {
  PENDING: "text-gray-400",
  IN_REVIEW: "text-sky-600",
  REVISION_NEEDED: "text-amber-600",
  APPROVED: "text-emerald-600",
};

function parseFirstImageUrl(fileUrl: string | null): string | null {
  if (!fileUrl) return null;
  try {
    const parsed = JSON.parse(fileUrl);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed[0];
  } catch {}
  return fileUrl;
}

function getLatestStage(stages: Stage[]): Stage | null {
  for (let i = STAGE_TYPES.length - 1; i >= 0; i--) {
    const stage = stages.find((s) => s.stageType === STAGE_TYPES[i]);
    if (stage) return stage;
  }
  return null;
}

export default function ItemGallery({ products }: { products: Product[] }) {
  const [query, setQuery] = useState("");

  const filtered = query.trim()
    ? products.filter((p) =>
        p.name.includes(query) ||
        p.character.name.includes(query) ||
        (p.licensee?.name ?? "自社製造").includes(query) ||
        (p.theme ?? "").includes(query)
      )
    : products;

  const groups = Object.values(
    filtered.reduce((acc, p) => {
      if (!acc[p.character.id]) acc[p.character.id] = { character: p.character, products: [] };
      acc[p.character.id].products.push(p);
      return acc;
    }, {} as Record<string, { character: Character; products: Product[] }>)
  ).sort((a, b) => a.character.name.localeCompare(b.character.name, "ja"));

  return (
    <div>
      <div className="px-5 py-4 border-b border-gray-100">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="商品名・キャラクター・ライセンシーで絞り込み"
          className="w-full max-w-sm border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {groups.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-16">該当する商品がありません</p>
      ) : (
        <div className="p-5 space-y-8">
          {groups.map(({ character, products: gProducts }) => (
            <div key={character.id}>
              <div className="flex items-center gap-2 mb-3">
                <h3 className="text-sm font-semibold text-gray-800">{character.name}</h3>
                {character.requiresAuthorReview && (
                  <span className="text-xs text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded">作家監修</span>
                )}
                <span className="text-xs text-gray-400">{gProducts.length}件</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                {gProducts.map((p) => {
                  const latest = getLatestStage(p.stages);
                  const imgUrl = parseFirstImageUrl(latest?.fileUrl ?? null);
                  const statusLabel = latest
                    ? `${STAGE_TYPE_LABELS[latest.stageType]} - ${SATO_STATUS_LABELS[latest.satoStatus] ?? latest.satoStatus}`
                    : "未開始";
                  const statusColor = latest ? (SATO_STATUS_COLORS[latest.satoStatus] ?? "text-gray-400") : "text-gray-300";
                  return (
                    <div
                      key={p.id}
                      onClick={() => window.location.href = `/products/${p.id}`}
                      className="cursor-pointer group"
                    >
                      <div className="aspect-square rounded-xl border border-gray-200 bg-gray-50 overflow-hidden mb-1.5 relative">
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt={p.name}
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">画像なし</div>
                        )}
                        {p.isCompleted && (
                          <span className="absolute top-1.5 right-1.5 bg-emerald-500 text-white text-xs px-1.5 py-0.5 rounded-full leading-none">校了</span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-gray-800 truncate leading-tight">{p.name}</p>
                      <p className="text-xs text-gray-400 truncate">{p.licensee?.name ?? "自社製造"}</p>
                      <p className={`text-xs truncate ${statusColor}`}>{statusLabel}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

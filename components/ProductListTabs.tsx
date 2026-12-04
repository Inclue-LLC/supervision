"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ProductForm from "./ProductForm";
import { StageType, AuthorStatus, STAGE_TYPE_LABELS, STAGE_TYPES } from "@/lib/types";
// STAGE_TYPES used for ordering in getLatestStage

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

type Props = {
  inProgress: Product[];
  completed: Product[];
  characters: Character[];
  licensees: Licensee[];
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
    const st = STAGE_TYPES[i];
    const stage = stages.find((s) => s.stageType === st);
    if (stage) return stage;
  }
  return null;
}

function CurrentStatus({ stages }: { stages: Stage[] }) {
  const latest = getLatestStage(stages);
  if (!latest) return <span className="text-xs text-gray-300">未開始</span>;
  const statusLabel = SATO_STATUS_LABELS[latest.satoStatus] ?? latest.satoStatus;
  const color = SATO_STATUS_COLORS[latest.satoStatus] ?? "text-gray-500";
  return (
    <span className={`text-xs font-medium ${color}`}>
      {STAGE_TYPE_LABELS[latest.stageType]} - {statusLabel}
    </span>
  );
}

function LatestImage({ stages }: { stages: Stage[] }) {
  const latest = getLatestStage(stages);
  const url = parseFirstImageUrl(latest?.fileUrl ?? null);
  if (!url) return <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-gray-300 text-xs shrink-0">—</div>;
  return (
    <img
      src={url}
      alt="最新画像"
      className="w-10 h-10 object-contain rounded-lg border border-gray-200 bg-gray-50 shrink-0"
    />
  );
}

function ProductTable({ products, emptyText }: { products: Product[]; emptyText: string }) {
  if (products.length === 0) {
    return (
      <p className="text-sm text-gray-400 text-center py-16">{emptyText}</p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-50 border-y border-gray-200">
          <tr>
            <th className="px-4 py-3 w-14" />
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">商品名</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">キャラクター</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">テーマ</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ライセンシー</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ステータス</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">更新日</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {products.map((p) => (
            <tr key={p.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => window.location.href = `/products/${p.id}`}>
              <td className="px-4 py-3">
                <LatestImage stages={p.stages} />
              </td>
              <td className="px-4 py-3 text-sm font-medium text-gray-900">{p.name}</td>
              <td className="px-4 py-3 text-sm text-gray-600">
                {p.character.name}
                {p.character.requiresAuthorReview && (
                  <span className="ml-1 text-xs text-purple-600 bg-purple-50 px-1 py-0.5 rounded">作家監修</span>
                )}
              </td>
              <td className="px-4 py-3 text-sm text-gray-500">{p.theme ?? <span className="text-gray-300">—</span>}</td>
              <td className="px-4 py-3 text-sm text-gray-500">{p.licensee?.name ?? "自社製造"}</td>
              <td className="px-4 py-3">
                <CurrentStatus stages={p.stages} />
              </td>
              <td className="px-4 py-3 text-xs text-gray-400">
                {new Date(p.updatedAt).toLocaleDateString("ja-JP")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ItemGallery({ products }: { products: Product[] }) {
  const [query, setQuery] = useState("");

  const filtered = query.trim()
    ? products.filter((p) =>
        p.name.includes(query) ||
        p.character.name.includes(query) ||
        (p.licensee?.name ?? "自社製造").includes(query) ||
        (p.theme ?? "").includes(query)
      )
    : products;

  // Group by character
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
                  return (
                    <div
                      key={p.id}
                      onClick={() => window.location.href = `/products/${p.id}`}
                      className="cursor-pointer group"
                    >
                      <div className="aspect-square rounded-xl border border-gray-200 bg-gray-50 overflow-hidden mb-1.5">
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt={p.name}
                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">画像なし</div>
                        )}
                      </div>
                      <p className="text-xs font-medium text-gray-800 truncate leading-tight">{p.name}</p>
                      <p className="text-xs text-gray-400 truncate">{p.licensee?.name ?? "自社製造"}</p>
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

export default function ProductListTabs({ inProgress, completed, characters, licensees }: Props) {
  const [tab, setTab] = useState<"progress" | "completed" | "gallery">("progress");
  const [showForm, setShowForm] = useState(false);
  const allProducts = [...inProgress, ...completed];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex gap-0.5 border-b border-gray-200">
          <button
            onClick={() => setTab("progress")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === "progress" ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            進行中 <span className="ml-1 bg-blue-100 text-blue-700 text-xs px-1.5 py-0.5 rounded-full">{inProgress.length}</span>
          </button>
          <button
            onClick={() => setTab("completed")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === "completed" ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            校了済み <span className="ml-1 bg-gray-100 text-gray-600 text-xs px-1.5 py-0.5 rounded-full">{completed.length}</span>
          </button>
          <button
            onClick={() => setTab("gallery")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === "gallery" ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            アイテム画像一覧 <span className="ml-1 bg-gray-100 text-gray-600 text-xs px-1.5 py-0.5 rounded-full">{allProducts.length}</span>
          </button>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          + 商品追加
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {tab === "progress" && <ProductTable products={inProgress} emptyText="進行中の商品はありません" />}
        {tab === "completed" && <ProductTable products={completed} emptyText="校了済みの商品はありません" />}
        {tab === "gallery" && <ItemGallery products={allProducts} />}
      </div>

      {showForm && (
        <ProductForm
          characters={characters}
          licensees={licensees}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  );
}

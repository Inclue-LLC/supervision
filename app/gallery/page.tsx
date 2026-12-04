import { prisma } from "@/lib/prisma";
import ItemGallery from "@/components/ItemGallery";

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const products = await prisma.product.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      character: { select: { id: true, name: true, requiresAuthorReview: true } },
      licensee: { select: { id: true, name: true } },
      stages: { select: { stageType: true, satoStatus: true, authorStatus: true, fileUrl: true } },
    },
  });

  const serialized = products.map((p) => ({
    ...p,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  }));

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">アイテム画像一覧</h1>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <ItemGallery products={serialized} />
      </div>
    </div>
  );
}

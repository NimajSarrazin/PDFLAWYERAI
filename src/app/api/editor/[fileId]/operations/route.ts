/**
 * API de persistance des opérations d'édition PDF.
 *
 * GET  — liste les opérations de l'utilisateur pour un fichier (lecture seule).
 * POST — crée ou remplace une opération (upsert par `layerId` dans le payload).
 *        Réservé aux abonnés lifetime.
 */
import { NextResponse } from "next/server";import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { db } from "@/db";
import { isLifetimeSubscriber } from "@/lib/permissions";

type OperationInput = {
  opType?: "add_text" | "highlight" | "edit_text" | string;
  opPayload?: Record<string, unknown>;
};

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  const { getUser } = await getKindeServerSession();
  const user = await getUser();
  if (!user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { fileId } = await params;

  const file = await db.file.findFirst({
    where: { id: fileId, userId: user.id, deletedAt: null },
    select: { id: true },
  });
  if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const operations = await db.pdfEditOperation.findMany({
    where: { fileId, userId: user.id },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ operations });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  const { getUser } = await getKindeServerSession();
  const user = await getUser();
  if (!user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const canEdit = await isLifetimeSubscriber(user.id);
  if (!canEdit) return NextResponse.json({ error: "Lifetime required" }, { status: 403 });

  const { fileId } = await params;
  const input = (await req.json()) as OperationInput;

  if (!input.opType || !input.opPayload) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const file = await db.file.findFirst({
    where: { id: fileId, userId: user.id, deletedAt: null },
    select: { id: true },
  });
  if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const layerId =
    typeof input.opPayload.layerId === "string" ? input.opPayload.layerId : null;

  if (layerId) {
    const existing = await db.pdfEditOperation.findMany({
      where: { fileId, userId: user.id },
    });
    const toDelete = existing.filter(
      (op) =>
        op.opPayload &&
        typeof op.opPayload === "object" &&
        (op.opPayload as Record<string, unknown>).layerId === layerId
    );
    if (toDelete.length > 0) {
      await db.pdfEditOperation.deleteMany({
        where: { id: { in: toDelete.map((op) => op.id) } },
      });
    }
  }

  const operation = await db.pdfEditOperation.create({
    data: {
      fileId,
      userId: user.id,
      opType: input.opType,
      opPayload: input.opPayload,
    },
  });

  return NextResponse.json({ operation });
}

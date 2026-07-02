/**
 * Suppression d'une opération d'édition PDF.
 * Réservé aux abonnés lifetime ; vérifie la propriété du fichier.
 */
import { NextResponse } from "next/server";import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { db } from "@/db";
import { isLifetimeSubscriber } from "@/lib/permissions";

export async function DELETE(
  _req: Request,
  {
    params,
  }: { params: Promise<{ fileId: string; operationId: string }> }
) {
  const { getUser } = await getKindeServerSession();
  const user = await getUser();
  if (!user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const canEdit = await isLifetimeSubscriber(user.id);
  if (!canEdit) return NextResponse.json({ error: "Lifetime required" }, { status: 403 });

  const { fileId, operationId } = await params;

  const file = await db.file.findFirst({
    where: { id: fileId, userId: user.id, deletedAt: null },
    select: { id: true },
  });
  if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const operation = await db.pdfEditOperation.findFirst({
    where: { id: operationId, fileId, userId: user.id },
    select: { id: true },
  });
  if (!operation) return NextResponse.json({ error: "Operation not found" }, { status: 404 });

  await db.pdfEditOperation.delete({ where: { id: operationId } });
  return NextResponse.json({ success: true });
}

import { Prisma } from "@prisma/client";
import { db } from "@/db";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { indexPdf } from "@/lib/rag";
import { isLifetimeSubscriber } from "@/lib/permissions";
import { ApiError } from "@/lib/api-auth";

export async function getOwnedFile(userId: string, fileId: string) {
  const file = await db.file.findFirst({
    where: { id: fileId, userId, deletedAt: null },
  });
  if (!file) throw new ApiError(404, "File not found", "NOT_FOUND");
  return file;
}

export async function getFileWithUrl(userId: string, fileId: string) {
  const file = await getOwnedFile(userId, fileId);
  let url = file.url;
  const storage = supabaseAdmin ?? supabase;
  if (storage && (!url || url === "")) {
    const { data } = await storage.storage.from("files").createSignedUrl(file.key, 3600);
    url = data?.signedUrl ?? "";
  }
  return { ...file, url };
}

export async function getFileProcessedStatus(userId: string, fileId: string) {
  await getOwnedFile(userId, fileId);
  const count = await db.pdfChunk.count({ where: { fileId } });
  return { processed: count > 0, chunksCount: count };
}

export async function processPdf(userId: string, fileId: string) {
  const file = await getOwnedFile(userId, fileId);
  const storage = supabaseAdmin;
  if (!storage) throw new ApiError(500, "Storage not configured");

  const { data: blob, error } = await storage.storage.from("files").download(file.key);
  if (error || !blob) throw new ApiError(500, "Could not download file");

  const buffer = Buffer.from(await blob.arrayBuffer());
  const chunksCount = await indexPdf(fileId, buffer);
  return { success: true as const, chunksCount };
}

export async function servePdf(userId: string, fileId: string) {
  const file = await getOwnedFile(userId, fileId);
  const storage = supabaseAdmin;
  if (!storage) throw new ApiError(503, "Storage not configured");

  const { data: blob, error } = await storage.storage.from("files").download(file.key);
  if (error || !blob) throw new ApiError(500, "Could not download file");

  const buffer = Buffer.from(await blob.arrayBuffer());
  return { buffer, fileName: file.name };
}

export async function listEditOperations(userId: string, fileId: string) {
  await getOwnedFile(userId, fileId);
  return db.pdfEditOperation.findMany({
    where: { fileId, userId },
    orderBy: { createdAt: "asc" },
  });
}

export async function upsertEditOperation(
  userId: string,
  fileId: string,
  opType: string,
  opPayload: Record<string, unknown>
) {
  const canEdit = await isLifetimeSubscriber(userId);
  if (!canEdit) throw new ApiError(403, "Lifetime required");

  await getOwnedFile(userId, fileId);

  const layerId = typeof opPayload.layerId === "string" ? opPayload.layerId : null;
  if (layerId) {
    const existing = await db.pdfEditOperation.findMany({ where: { fileId, userId } });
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

  return db.pdfEditOperation.create({
    data: {
      fileId,
      userId,
      opType,
      opPayload: opPayload as Prisma.InputJsonValue,
    },
  });
}

export async function deleteEditOperation(
  userId: string,
  fileId: string,
  operationId: string
) {
  const canEdit = await isLifetimeSubscriber(userId);
  if (!canEdit) throw new ApiError(403, "Lifetime required");

  await getOwnedFile(userId, fileId);

  const operation = await db.pdfEditOperation.findFirst({
    where: { id: operationId, fileId, userId },
    select: { id: true },
  });
  if (!operation) throw new ApiError(404, "Operation not found");

  await db.pdfEditOperation.delete({ where: { id: operationId } });
  return { success: true as const };
}

export async function getEditOperationsForExport(userId: string, fileId: string) {
  const canEdit = await isLifetimeSubscriber(userId);
  if (!canEdit) throw new ApiError(403, "Lifetime required");

  const file = await getOwnedFile(userId, fileId);
  if (!supabaseAdmin) throw new ApiError(503, "Storage unavailable");

  const { data, error } = await supabaseAdmin.storage.from("files").download(file.key);
  if (error || !data) throw new ApiError(500, "Unable to download PDF");

  const operations = await db.pdfEditOperation.findMany({
    where: { fileId, userId },
    orderBy: { createdAt: "asc" },
  });

  return {
    fileName: file.name,
    originalBytes: await data.arrayBuffer(),
    operations,
  };
}

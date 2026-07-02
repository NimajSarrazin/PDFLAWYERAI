import { db } from "@/db";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { validateUpload, getUserUsage, formatFileSize } from "@/lib/subscription";
import { ApiError } from "@/lib/api-auth";

const BUCKET = "files";

function sanitize(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 200);
}

export async function listFiles(userId: string) {
  return db.file.findMany({
    where: { userId, deletedAt: null },
    orderBy: { createdAt: "desc" },
  });
}

export async function getUploadUsage(userId: string) {
  const usage = await getUserUsage(userId);
  return {
    planTier: usage.plan.tier,
    planName: usage.plan.name,
    maxFileSizeBytes: usage.plan.maxFileSizeBytes,
    maxFileSizeLabel: formatFileSize(usage.plan.maxFileSizeBytes),
    maxUploadsPerMonth: usage.plan.maxUploadsPerMonth,
    uploadsThisMonth: usage.uploadsThisMonth,
    uploadsRemaining: usage.uploadsRemaining,
    totalDocuments: usage.totalDocuments,
    canUpload: usage.canUpload,
  };
}

export async function deleteFile(userId: string, fileId: string) {
  const file = await db.file.findFirst({
    where: { id: fileId, userId, deletedAt: null },
  });
  if (!file) throw new ApiError(404, "File not found", "NOT_FOUND");

  const storage = supabaseAdmin ?? supabase;
  if (storage) {
    await storage.storage.from(BUCKET).remove([file.key]);
  }

  await db.file.update({
    where: { id: fileId },
    data: { deletedAt: new Date() },
  });

  return { success: true as const, key: file.key };
}

export async function prepareUpload(userId: string, fileName: string, fileSize: number) {
  if (!fileName.toLowerCase().endsWith(".pdf")) {
    throw new ApiError(400, "Only PDF files are allowed");
  }

  const validation = await validateUpload(userId, fileSize);
  if (!validation.ok) {
    throw new ApiError(400, validation.error, validation.code);
  }

  const safeName = sanitize(fileName) || "document.pdf";
  const key = `${userId}/${Date.now()}-${safeName}`;
  const storageClient = supabaseAdmin ?? supabase;

  if (!storageClient) {
    return { direct: true as const, key, fileName };
  }

  const { data, error } = await storageClient.storage.from(BUCKET).createSignedUploadUrl(key);
  if (error || !data) {
    console.error("[upload/prepare] Signed URL error:", error);
    throw new ApiError(500, "Could not prepare upload");
  }

  return {
    direct: false as const,
    signedUrl: data.signedUrl,
    token: data.token,
    key,
    fileName,
  };
}

export async function completeUpload(
  userId: string,
  key: string,
  fileName: string,
  fileSize: number
) {
  if (!key.startsWith(`${userId}/`)) {
    throw new ApiError(403, "Invalid upload key");
  }

  const validation = await validateUpload(userId, fileSize);
  if (!validation.ok) {
    throw new ApiError(400, validation.error, validation.code);
  }

  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const publicUrl =
    supabaseUrl &&
    `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${BUCKET}/${key}`;

  const created = await db.file.create({
    data: { userId, name: fileName, key, size: fileSize, url: publicUrl || "" },
  });

  return {
    success: true as const,
    file: { id: created.id, name: created.name, key: created.key },
    warning: publicUrl ? undefined : "File saved but storage URL unavailable.",
  };
}

export async function uploadFileDirect(userId: string, file: File) {
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    throw new ApiError(400, "Only PDF files are allowed");
  }

  const validation = await validateUpload(userId, file.size);
  if (!validation.ok) {
    throw new ApiError(400, validation.error, validation.code);
  }

  const safeName = sanitize(file.name) || "document.pdf";
  const key = `${userId}/${Date.now()}-${safeName}`;
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const storageClient = supabaseAdmin ?? supabase;

  if (!storageClient) {
    const created = await db.file.create({
      data: { userId, name: file.name, key, size: file.size, url: "" },
    });
    return {
      success: true as const,
      file: { id: created.id, name: created.name, key: created.key },
    };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const { error: uploadError } = await storageClient.storage
    .from(BUCKET)
    .upload(key, buffer, { contentType: "application/pdf", upsert: false });

  let publicUrl = "";
  if (uploadError) {
    const msg = uploadError.message ?? "";
    const isNetworkError =
      msg.includes("fetch failed") ||
      (uploadError as Error & { cause?: Error })?.cause?.message?.includes("ENOTFOUND");
    const isInvalidJwt = msg.includes("Invalid Compact JWS") || msg.includes("JWT");
    if (isNetworkError) {
      console.warn("[upload] Supabase storage unreachable, saving metadata only:", msg);
    } else if (isInvalidJwt) {
      throw new ApiError(500, "Invalid Supabase anon key.");
    } else {
      throw new ApiError(500, "Upload failed: " + msg);
    }
  } else {
    publicUrl =
      supabaseUrl &&
      `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${BUCKET}/${key}`;
  }

  const created = await db.file.create({
    data: { userId, name: file.name, key, size: file.size, url: publicUrl || "" },
  });

  return {
    success: true as const,
    file: { id: created.id, name: created.name, key: created.key },
    warning: publicUrl ? undefined : "File saved but storage unavailable.",
  };
}

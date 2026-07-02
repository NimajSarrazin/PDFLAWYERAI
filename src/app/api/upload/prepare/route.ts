import { NextResponse } from "next/server";
import { requireAuth, handleApiError, ApiError } from "@/lib/api-auth";
import { prepareUpload } from "@/lib/services/upload";

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = (await req.json()) as { fileName?: string; fileSize?: number };
    const fileName = body.fileName?.trim();
    const fileSize = body.fileSize;

    if (!fileName || typeof fileSize !== "number" || fileSize <= 0) {
      throw new ApiError(400, "fileName and fileSize are required");
    }

    const result = await prepareUpload(user.id, fileName, fileSize);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

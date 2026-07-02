import { NextResponse } from "next/server";
import { requireAuth, handleApiError, ApiError } from "@/lib/api-auth";
import { completeUpload } from "@/lib/services/upload";

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = (await req.json()) as {
      key?: string;
      fileName?: string;
      fileSize?: number;
    };

    const { key, fileName, fileSize } = body;
    if (!key || !fileName || typeof fileSize !== "number" || fileSize <= 0) {
      throw new ApiError(400, "key, fileName and fileSize are required");
    }

    const result = await completeUpload(user.id, key, fileName, fileSize);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

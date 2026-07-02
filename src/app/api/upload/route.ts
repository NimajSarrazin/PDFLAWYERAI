import { NextResponse } from "next/server";
import { requireDbUser, handleApiError, ApiError } from "@/lib/api-auth";
import { listFiles, uploadFileDirect } from "@/lib/services/upload";

export async function GET() {
  try {
    const user = await requireDbUser();
    const files = await listFiles(user.id);
    return NextResponse.json(files);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireDbUser();
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file || !(file instanceof File)) {
      throw new ApiError(400, "No file or invalid file");
    }
    const result = await uploadFileDirect(user.id, file);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

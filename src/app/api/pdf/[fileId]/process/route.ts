import { NextResponse } from "next/server";
import { requireAuth, handleApiError } from "@/lib/api-auth";
import { processPdf } from "@/lib/services/pdf";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  try {
    const user = await requireAuth();
    const { fileId } = await params;
    const result = await processPdf(user.id, fileId);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

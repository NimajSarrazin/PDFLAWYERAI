import { NextResponse } from "next/server";
import { requireAuth, handleApiError, ApiError } from "@/lib/api-auth";
import { listEditOperations, upsertEditOperation } from "@/lib/services/pdf";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  try {
    const user = await requireAuth();
    const { fileId } = await params;
    const operations = await listEditOperations(user.id, fileId);
    return NextResponse.json({ operations });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  try {
    const user = await requireAuth();
    const { fileId } = await params;
    const body = (await req.json()) as {
      opType?: string;
      opPayload?: Record<string, unknown>;
    };

    if (!body.opType || !body.opPayload) {
      throw new ApiError(400, "Invalid payload");
    }

    const operation = await upsertEditOperation(
      user.id,
      fileId,
      body.opType,
      body.opPayload
    );
    return NextResponse.json({ operation });
  } catch (err) {
    return handleApiError(err);
  }
}

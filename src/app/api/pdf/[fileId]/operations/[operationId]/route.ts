import { NextResponse } from "next/server";
import { requireAuth, handleApiError } from "@/lib/api-auth";
import { deleteEditOperation } from "@/lib/services/pdf";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ fileId: string; operationId: string }> }
) {
  try {
    const user = await requireAuth();
    const { fileId, operationId } = await params;
    const result = await deleteEditOperation(user.id, fileId, operationId);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

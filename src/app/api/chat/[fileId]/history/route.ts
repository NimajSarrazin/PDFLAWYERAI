import { NextResponse } from "next/server";
import { requireDbUser, handleApiError } from "@/lib/api-auth";
import { deleteChatHistory, getChatHistory } from "@/lib/services/chat";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  try {
    const user = await requireDbUser();
    const { fileId } = await params;
    const data = await getChatHistory(user.id, fileId);
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  try {
    const user = await requireDbUser();
    const { fileId } = await params;
    const data = await deleteChatHistory(user.id, fileId);
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}

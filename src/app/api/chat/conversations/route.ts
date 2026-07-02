import { NextResponse } from "next/server";
import { requireDbUser, handleApiError } from "@/lib/api-auth";
import { listChatConversations } from "@/lib/services/chat";

export async function GET() {
  try {
    const user = await requireDbUser();
    const conversations = await listChatConversations(user.id);
    return NextResponse.json({ conversations });
  } catch (err) {
    return handleApiError(err);
  }
}

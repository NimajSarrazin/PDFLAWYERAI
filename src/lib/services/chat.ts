import { db } from "@/db";
import {
  getDocumentChatHistory,
  getDocumentChatUsageForUser,
} from "@/lib/document-chat";
import { getUserPlan } from "@/lib/subscription";
import { ApiError } from "@/lib/api-auth";

export async function getChatHistory(userId: string, fileId: string) {
  const file = await db.file.findFirst({
    where: { id: fileId, userId, deletedAt: null },
    select: { id: true },
  });
  if (!file) throw new ApiError(404, "File not found", "NOT_FOUND");

  try {
    const [messages, usage] = await Promise.all([
      getDocumentChatHistory(fileId, userId),
      getDocumentChatUsageForUser(fileId, userId),
    ]);
    return { messages, usage };
  } catch (err) {
    console.error("[getChatHistory]", err);
    const plan = await getUserPlan(userId);
    return {
      messages: [],
      usage: {
        questionsAsked: 0,
        questionsRemaining: plan.maxQuestionsPerDocument,
        maxQuestionsPerDocument: plan.maxQuestionsPerDocument,
        canAsk: true,
      },
    };
  }
}

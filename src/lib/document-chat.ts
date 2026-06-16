import type { UIMessage } from "ai";
import { db } from "@/db";
import { getUserPlan, type PlanLimits } from "@/lib/subscription";

export type StoredChatMessage = {
  id: string;
  role: "user" | "assistant";
  parts: Array<{ type: "text"; text: string }>;
};

export type DocumentChatUsage = {
  questionsAsked: number;
  questionsRemaining: number | null;
  maxQuestionsPerDocument: number | null;
  canAsk: boolean;
};

function getTextFromUIMessage(m: UIMessage): string {
  if (!m.parts || m.parts.length === 0) return "";
  return m.parts
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("");
}

export function canAskDocumentQuestion(
  plan: PlanLimits,
  questionsAsked: number
): boolean {
  if (plan.maxQuestionsPerDocument === null) return true;
  return questionsAsked < plan.maxQuestionsPerDocument;
}

export function getDocumentChatUsage(
  plan: PlanLimits,
  questionsAsked: number
): DocumentChatUsage {
  const max = plan.maxQuestionsPerDocument;
  const questionsRemaining =
    max === null ? null : Math.max(0, max - questionsAsked);

  return {
    questionsAsked,
    questionsRemaining,
    maxQuestionsPerDocument: max,
    canAsk: canAskDocumentQuestion(plan, questionsAsked),
  };
}

export async function countDocumentUserQuestions(
  fileId: string,
  userId: string
): Promise<number> {
  return db.documentChatMessage.count({
    where: { fileId, userId, role: "user" },
  });
}

export async function getDocumentChatUsageForUser(
  fileId: string,
  userId: string
): Promise<DocumentChatUsage> {
  const [plan, questionsAsked] = await Promise.all([
    getUserPlan(userId),
    countDocumentUserQuestions(fileId, userId),
  ]);
  return getDocumentChatUsage(plan, questionsAsked);
}

export async function getDocumentChatHistory(
  fileId: string,
  userId: string
): Promise<StoredChatMessage[]> {
  const rows = await db.documentChatMessage.findMany({
    where: { fileId, userId },
    orderBy: { createdAt: "asc" },
  });

  return rows.map((row) => ({
    id: row.id,
    role: row.role as "user" | "assistant",
    parts: [{ type: "text" as const, text: row.content }],
  }));
}

export async function saveDocumentChatMessage(
  fileId: string,
  userId: string,
  role: "user" | "assistant",
  content: string
): Promise<void> {
  const trimmed = content.trim();
  if (!trimmed) return;

  await db.documentChatMessage.create({
    data: {
      fileId,
      userId,
      role,
      content: trimmed,
    },
  });
}

export type DocumentChatValidationResult =
  | { ok: true; isNewQuestion: boolean }
  | { ok: false; error: string; code: "quota_exceeded" | "invalid_request" };

export async function validateDocumentChatRequest(
  fileId: string,
  userId: string,
  messages: UIMessage[]
): Promise<DocumentChatValidationResult> {
  const requestUserCount = messages.filter((m) => m.role === "user").length;
  let storedUserCount = 0;

  try {
    storedUserCount = await countDocumentUserQuestions(fileId, userId);
  } catch (err) {
    console.error("[document-chat] Failed to count stored questions:", err);
    return { ok: true, isNewQuestion: true };
  }

  if (requestUserCount > storedUserCount + 1) {
    return {
      ok: false,
      code: "invalid_request",
      error: "Invalid chat history.",
    };
  }

  const isNewQuestion = requestUserCount === storedUserCount + 1;
  if (!isNewQuestion) {
    return { ok: true, isNewQuestion: false };
  }

  const plan = await getUserPlan(userId);
  if (!canAskDocumentQuestion(plan, storedUserCount)) {
    const limit = plan.maxQuestionsPerDocument ?? 0;
    return {
      ok: false,
      code: "quota_exceeded",
      error: `Question limit reached for this document (${limit} on ${plan.name} plan).`,
    };
  }

  return { ok: true, isNewQuestion: true };
}

export async function persistNewUserQuestion(
  fileId: string,
  userId: string,
  messages: UIMessage[]
): Promise<void> {
  const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");
  if (!lastUserMessage) return;

  const content = getTextFromUIMessage(lastUserMessage).trim();
  if (!content) return;

  await saveDocumentChatMessage(fileId, userId, "user", content);
}

export async function persistAssistantReply(
  fileId: string,
  userId: string,
  messages: UIMessage[]
): Promise<void> {
  const lastAssistantMessage = [...messages]
    .reverse()
    .find((m) => m.role === "assistant");
  if (!lastAssistantMessage) return;

  const content = getTextFromUIMessage(lastAssistantMessage).trim();
  if (!content) return;

  const storedAssistantCount = await db.documentChatMessage.count({
    where: { fileId, userId, role: "assistant" },
  });
  const assistantCountInRequest = messages.filter(
    (m) => m.role === "assistant"
  ).length;

  if (assistantCountInRequest <= storedAssistantCount) return;

  await saveDocumentChatMessage(fileId, userId, "assistant", content);
}

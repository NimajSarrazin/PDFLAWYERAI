import { requireDbUser, ApiError } from "@/lib/api-auth";
import { db } from "@/db";
import { getIndexedChunkCount, retrieveChunks } from "@/lib/rag";
import { buildDocumentLawyerPrompt } from "@/lib/lawyer-ai-prompt";
import {
  getOpenRouterChatModel,
  createOpenRouterStreamResponse,
  shouldAttachPdfToOpenRouter,
} from "@/lib/openrouter";
import { servePdf } from "@/lib/services/pdf";
import {
  persistAssistantReply,
  persistNewUserQuestion,
  validateDocumentChatRequest,
} from "@/lib/document-chat";
import { convertToModelMessages, type UIMessage } from "ai";

const MAX_OUTPUT_TOKENS = 4096;

function getTextFromUIMessage(m: UIMessage): string {
  if (!m.parts || m.parts.length === 0) return "";
  return m.parts
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("");
}

export async function POST(req: Request) {
  try {
    const user = await requireDbUser();

    const body = await req.json();
    const { fileId, messages, locale } = body as {
      fileId: string;
      messages: UIMessage[];
      locale?: string;
    };

    if (!fileId || !messages?.length) {
      return new Response("Missing fileId or messages", { status: 400 });
    }

    const file = await db.file.findFirst({
      where: { id: fileId, userId: user.id, deletedAt: null },
    });
    if (!file) {
      return new Response("File not found", { status: 404 });
    }

    const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");
    const userQuestion = lastUserMessage ? getTextFromUIMessage(lastUserMessage).trim() : "";
    if (!userQuestion) {
      return new Response("No question provided", { status: 400 });
    }

    const validation = await validateDocumentChatRequest(fileId, user.id, messages);
    if (!validation.ok) {
      return new Response(validation.error, {
        status: validation.code === "quota_exceeded" ? 402 : 400,
      });
    }

    if (validation.isNewQuestion) {
      try {
        await persistNewUserQuestion(fileId, user.id, messages);
      } catch (persistErr) {
        console.error("[chat] Failed to persist user message:", persistErr);
      }
    }

    if (!process.env.OPENROUTER_API_KEY) {
      return new Response("OPENROUTER_API_KEY not configured", { status: 500 });
    }

    const chatModel = getOpenRouterChatModel();
    const indexedChunks = await getIndexedChunkCount(fileId);
    const attachPdf = shouldAttachPdfToOpenRouter(indexedChunks);

    const chunks =
      indexedChunks > 0 ? await retrieveChunks(fileId, userQuestion) : [];

    const contextBlock = chunks
      .map((c) => `[Page ${c.pageNumber}]\n${c.content}`)
      .join("\n\n---\n\n");

    const systemPrompt = buildDocumentLawyerPrompt(
      file.name,
      contextBlock,
      locale,
      { openRouterPdf: attachPdf }
    );

    const modelMessages = await convertToModelMessages(messages);

    const pdfFile = attachPdf
      ? await servePdf(user.id, fileId).then(({ buffer, fileName }) => ({
          filename: fileName,
          buffer,
        }))
      : undefined;

    return createOpenRouterStreamResponse({
      model: chatModel,
      messages: modelMessages,
      system: systemPrompt,
      maxTokens: MAX_OUTPUT_TOKENS,
      originalMessages: messages,
      signal: req.signal,
      pdfFile,
      onFinish: async ({ messages: finishedMessages, isAborted }) => {
        if (isAborted) return;
        try {
          await persistAssistantReply(fileId, user.id, finishedMessages);
        } catch (persistErr) {
          console.error("[chat] Failed to persist assistant message:", persistErr);
        }
      },
    });
  } catch (err) {
    console.error("[chat]", err);
    if (err instanceof ApiError) {
      return new Response(err.message, { status: err.status });
    }
    return new Response(
      err instanceof Error ? err.message : "Chat failed",
      { status: 500 }
    );
  }
}

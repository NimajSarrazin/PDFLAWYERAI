import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import {
  streamText,
  convertToModelMessages,
  consumeStream,
  type UIMessage,
} from "ai";
import { db } from "@/db";
import { getIndexedChunkCount, retrieveChunks } from "@/lib/rag";
import { buildDocumentLawyerPrompt } from "@/lib/lawyer-ai-prompt";
import {
  getOpenRouterChatModel,
  getOpenRouterClient,
} from "@/lib/openrouter";
import {
  persistAssistantReply,
  persistNewUserQuestion,
  validateDocumentChatRequest,
} from "@/lib/document-chat";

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
    const { getUser } = await getKindeServerSession();
    const user = await getUser();
    if (!user?.id) {
      return new Response("Unauthorized", { status: 401 });
    }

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
      where: { id: fileId, userId: user.id },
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

    const openrouter = getOpenRouterClient();
    const chatModel = getOpenRouterChatModel();

    const indexedChunks = await getIndexedChunkCount(fileId);
    if (indexedChunks === 0) {
      return new Response(
        "Document not indexed. Re-open the preview page to index the PDF.",
        { status: 422 }
      );
    }

    const chunks = await retrieveChunks(fileId, userQuestion);

    const contextBlock = chunks
      .map((c) => `[Page ${c.pageNumber}]\n${c.content}`)
      .join("\n\n---\n\n");

    const systemPrompt = buildDocumentLawyerPrompt(file.name, contextBlock, locale);

    const modelMessages = await convertToModelMessages(messages);

    const result = streamText({
      model: openrouter(chatModel),
      system: systemPrompt,
      messages: modelMessages,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      abortSignal: req.signal,
      onError: ({ error }) => {
        console.error("[chat] OpenRouter error:", error);
      },
    });

    return result.toUIMessageStreamResponse({
      originalMessages: messages,
      consumeSseStream: consumeStream,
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
    return new Response(
      err instanceof Error ? err.message : "Chat failed",
      { status: 500 }
    );
  }
}

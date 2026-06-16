import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { streamText, convertToModelMessages, type UIMessage } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { db } from "@/db";
import { getIndexedChunkCount, retrieveChunks } from "@/lib/rag";
import { buildDocumentLawyerPrompt } from "@/lib/lawyer-ai-prompt";

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});
const CHAT_MODEL = process.env.OPENROUTER_CHAT_MODEL ?? "anthropic/claude-3.5-haiku";
const MAX_OUTPUT_TOKENS = 4096;

function getTextFromUIMessage(m: UIMessage): string {
  if (typeof m.content === "string" && m.content.trim().length > 0) {
    return m.content;
  }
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

    if (!process.env.OPENROUTER_API_KEY) {
      return new Response("OPENROUTER_API_KEY not configured", { status: 500 });
    }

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
      model: openrouter(CHAT_MODEL),
      system: systemPrompt,
      messages: modelMessages,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    });

    return result.toUIMessageStreamResponse();
  } catch (err) {
    console.error("[chat]", err);
    return new Response(
      err instanceof Error ? err.message : "Chat failed",
      { status: 500 }
    );
  }
}

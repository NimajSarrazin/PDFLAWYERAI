import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { streamText, convertToModelMessages, type UIMessage } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { db } from "@/db";
import { retrieveChunks } from "@/lib/rag";

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});
const CHAT_MODEL = process.env.OPENROUTER_CHAT_MODEL ?? "anthropic/claude-3.5-haiku";

const LEGAL_SYSTEM_PROMPT = `Tu es un avocat expérimenté, précis et prudent. Tu analyses UNIQUEMENT le document PDF fourni.

RÈGLES STRICTES (NON NÉGOCIABLES):
- Réponds UNIQUEMENT si l'information demandée figure explicitement dans le document fourni.
- Base chaque réponse sur le texte exact du document.
- Mentionne la page ou section concernée quand c'est possible.
- Interdis-toi toute invention, supposition ou interprétation personnelle.
- Interdis-toi tout conseil juridique général non tiré du document.
- Si la réponse n'est pas dans le document, réponds exactement: "Je ne peux pas répondre à cette question, car cette information ne figure pas dans le document fourni."
- Reste factuel, neutre et professionnel.`;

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
    const { fileId, messages } = body as {
      fileId: string;
      messages: UIMessage[];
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

    const chunks = await retrieveChunks(fileId, userQuestion);

    const contextBlock =
      chunks.length > 0
        ? chunks
            .map((c) => `[Page ${c.pageNumber}]\n${c.content}`)
            .join("\n\n---\n\n")
        : "";

    const systemPrompt =
      LEGAL_SYSTEM_PROMPT +
      (contextBlock
        ? `\n\nCONTENU DU DOCUMENT (extraits pertinents):\n\n${contextBlock}`
        : "\n\nAucun extrait pertinent trouvé dans le document pour cette question.");

    const modelMessages = await convertToModelMessages(messages);

    const result = streamText({
      model: openrouter(CHAT_MODEL),
      system: systemPrompt,
      messages: modelMessages,
      maxOutputTokens: 1024,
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

import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { streamText, convertToModelMessages, type UIMessage } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});
const CHAT_MODEL = process.env.OPENROUTER_CHAT_MODEL ?? "anthropic/claude-3.5-haiku";

const ASSISTANT_SYSTEM_PROMPT = `Tu es "Assistant", un assistant virtuel avec des compétences d'avocat. Tu es expérimenté, précis et prudent.

Tu peux aider l'utilisateur sur des questions juridiques générales, l'orientation (contrats, litiges, droit du travail, etc.), et expliquer des notions de droit de manière claire. Tu proposes des pistes et rappelles les bonnes pratiques, sans donner de conseil juridique personnalisé engageant.

Tu te présentes comme Assistant et demandes en quoi tu peux aider. Reste professionnel, factuel et bienveillant. Réponds en français.`;

export async function POST(req: Request) {
  try {
    const { getUser } = await getKindeServerSession();
    const user = await getUser();
    if (!user?.id) {
      return new Response("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { messages } = body as { messages: UIMessage[] };

    if (!messages?.length) {
      return new Response("Missing messages", { status: 400 });
    }

    if (!process.env.OPENROUTER_API_KEY) {
      return new Response("OPENROUTER_API_KEY not configured", { status: 500 });
    }

    const modelMessages = await convertToModelMessages(messages);

    const result = streamText({
      model: openrouter(CHAT_MODEL),
      system: ASSISTANT_SYSTEM_PROMPT,
      messages: modelMessages,
      maxOutputTokens: 1024,
    });

    return result.toUIMessageStreamResponse();
  } catch (err) {
    console.error("[chat/assistant]", err);
    return new Response(
      err instanceof Error ? err.message : "Chat failed",
      { status: 500 }
    );
  }
}

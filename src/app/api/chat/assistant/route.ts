import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { streamText, convertToModelMessages, type UIMessage } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { LAWYER_AI_SYSTEM_PROMPT } from "@/lib/lawyer-ai-prompt";

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});
const CHAT_MODEL = process.env.OPENROUTER_CHAT_MODEL ?? "anthropic/claude-3.5-haiku";
const MAX_OUTPUT_TOKENS = 4096;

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
      system: LAWYER_AI_SYSTEM_PROMPT,
      messages: modelMessages,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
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

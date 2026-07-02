import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { convertToModelMessages, type UIMessage } from "ai";
import { LAWYER_AI_SYSTEM_PROMPT } from "@/lib/lawyer-ai-prompt";
import {
  getOpenRouterChatModel,
  createOpenRouterStreamResponse,
} from "@/lib/openrouter";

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

    const chatModel = getOpenRouterChatModel();
    const modelMessages = await convertToModelMessages(messages);

    return createOpenRouterStreamResponse({
      model: chatModel,
      messages: modelMessages,
      system: LAWYER_AI_SYSTEM_PROMPT,
      maxTokens: MAX_OUTPUT_TOKENS,
      signal: req.signal,
    });
  } catch (err) {
    console.error("[chat/assistant]", err);
    return new Response(
      err instanceof Error ? err.message : "Chat failed",
      { status: 500 }
    );
  }
}

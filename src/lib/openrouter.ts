/**
 * OpenRouter chat via the official REST API.
 *
 * Env:
 * - OPENROUTER_API_KEY (required)
 * - OPENROUTER_CHAT_MODEL (optional, default anthropic/claude-sonnet-4.6)
 * - OPENROUTER_PDF_ENGINE (optional: cloudflare-ai | mistral-ocr | native)
 * - OPENROUTER_PDF_ATTACHMENT (optional: fallback | always)
 * - NEXT_PUBLIC_APP_URL (HTTP-Referer)
 */
import {
  consumeStream,
  createUIMessageStream,
  createUIMessageStreamResponse,
  generateId,
  type ModelMessage,
  type UIMessage,
  type UIMessageStreamOnFinishCallback,
} from "ai";

export const OPENROUTER_CHAT_URL =
  "https://openrouter.ai/api/v1/chat/completions";

export const DEFAULT_CHAT_MODEL = "anthropic/claude-sonnet-4.6";

export function getOpenRouterChatModel(): string {
  return process.env.OPENROUTER_CHAT_MODEL?.trim() || DEFAULT_CHAT_MODEL;
}

export function getOpenRouterSiteUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
}

export function getOpenRouterSiteTitle(): string {
  return process.env.OPENROUTER_SITE_TITLE?.trim() || "PDF Lawyer AI";
}

export function requireOpenRouterApiKey(): string {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY not configured");
  }
  return apiKey;
}

/** Headers per https://openrouter.ai/docs/api-reference/overview */
export function getOpenRouterHeaders(): HeadersInit {
  return {
    Authorization: `Bearer ${requireOpenRouterApiKey()}`,
    "HTTP-Referer": getOpenRouterSiteUrl(),
    "X-OpenRouter-Title": getOpenRouterSiteTitle(),
    "Content-Type": "application/json",
  };
}

export type OpenRouterPdfEngine = "cloudflare-ai" | "mistral-ocr" | "native";

export function getOpenRouterPdfEngine(): OpenRouterPdfEngine {
  const engine = process.env.OPENROUTER_PDF_ENGINE?.trim();
  if (engine === "mistral-ocr" || engine === "native" || engine === "cloudflare-ai") {
    return engine;
  }
  return "cloudflare-ai";
}

/** OpenRouter file-parser plugin — https://openrouter.ai/docs/guides/overview/multimodal/pdfs */
export function getOpenRouterFileParserPlugins() {
  return [
    {
      id: "file-parser" as const,
      pdf: {
        engine: getOpenRouterPdfEngine(),
      },
    },
  ];
}

export function toPdfDataUrl(buffer: Buffer): string {
  return `data:application/pdf;base64,${buffer.toString("base64")}`;
}

export type OpenRouterPdfAttachment = {
  filename: string;
  buffer: Buffer;
};

export function shouldAttachPdfToOpenRouter(indexedChunks: number): boolean {
  if (process.env.OPENROUTER_PDF_ATTACHMENT?.trim() === "always") return true;
  return indexedChunks === 0;
}

export type OpenRouterChatMessage = {
  role: "system" | "user" | "assistant";
  content: string | unknown;
};

type OpenRouterChatRequestBody = {
  model: string;
  messages: OpenRouterChatMessage[] | ModelMessage[];
  max_tokens?: number;
  stream?: boolean;
  plugins?: ReturnType<typeof getOpenRouterFileParserPlugins>;
};

/** Direct POST to OpenRouter chat/completions (official fetch pattern). */
export async function fetchOpenRouterChatCompletions(
  body: OpenRouterChatRequestBody,
  init?: { signal?: AbortSignal }
): Promise<Response> {
  return fetch(OPENROUTER_CHAT_URL, {
    method: "POST",
    headers: getOpenRouterHeaders(),
    body: JSON.stringify(body),
    signal: init?.signal,
  });
}

/** Map OpenRouter auth failures to a clearer message (their API returns "User not found."). */
export function formatOpenRouterError(message: string): string {
  if (/user not found/i.test(message)) {
    return "Invalid OPENROUTER_API_KEY. Create or copy a key at openrouter.ai/keys, update .env.local, then restart the dev server.";
  }
  return message;
}

async function readOpenRouterError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as {
      error?: { message?: string };
    };
    return formatOpenRouterError(
      body.error?.message ?? `OpenRouter request failed (${response.status})`
    );
  } catch {
    return `OpenRouter request failed (${response.status})`;
  }
}

function buildOpenRouterMessages(
  messages: ModelMessage[],
  system?: string,
  pdfFile?: OpenRouterPdfAttachment
): OpenRouterChatMessage[] {
  const base: OpenRouterChatMessage[] = system
    ? [{ role: "system", content: system }]
    : [];

  for (const message of messages) {
    base.push({
      role: message.role as OpenRouterChatMessage["role"],
      content: message.content as OpenRouterChatMessage["content"],
    });
  }

  if (!pdfFile) return base;

  const filePart = {
    type: "file",
    file: {
      filename: pdfFile.filename,
      file_data: toPdfDataUrl(pdfFile.buffer),
    },
  };

  for (let i = base.length - 1; i >= 0; i--) {
    if (base[i].role !== "user") continue;

    const content = base[i].content;
    if (typeof content === "string") {
      base[i] = {
        role: "user",
        content: [{ type: "text", text: content }, filePart],
      };
    } else if (Array.isArray(content)) {
      base[i] = {
        role: "user",
        content: [...content, filePart],
      };
    }
    break;
  }

  return base;
}

/** Stream OpenRouter SSE into an AI SDK UI message response for useChat. */
export function createOpenRouterStreamResponse(options: {
  model: string;
  messages: ModelMessage[];
  system?: string;
  maxTokens?: number;
  originalMessages?: UIMessage[];
  signal?: AbortSignal;
  pdfFile?: OpenRouterPdfAttachment;
  onFinish?: UIMessageStreamOnFinishCallback<UIMessage>;
}): Response {
  const useFileParser = !!options.pdfFile;

  const stream = createUIMessageStream({
    originalMessages: options.originalMessages,
    onFinish: options.onFinish,
    execute: async ({ writer }) => {
      const requestBody: OpenRouterChatRequestBody = {
        model: options.model,
        messages: buildOpenRouterMessages(
          options.messages,
          options.system,
          options.pdfFile
        ),
        max_tokens: options.maxTokens ?? 4096,
        stream: true,
      };

      if (useFileParser) {
        requestBody.plugins = getOpenRouterFileParserPlugins();
      }

      const response = await fetchOpenRouterChatCompletions(requestBody, {
        signal: options.signal,
      });

      if (!response.ok) {
        writer.write({
          type: "error",
          errorText: await readOpenRouterError(response),
        });
        return;
      }

      if (!response.body) {
        writer.write({
          type: "error",
          errorText: "Empty response from OpenRouter",
        });
        return;
      }

      const textId = generateId();
      writer.write({ type: "text-start", id: textId });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;

            const data = trimmed.slice(5).trim();
            if (!data || data === "[DONE]") continue;

            try {
              const parsed = JSON.parse(data) as {
                choices?: Array<{ delta?: { content?: string } }>;
                error?: { message?: string };
              };

              if (parsed.error?.message) {
                writer.write({
                  type: "error",
                  errorText: formatOpenRouterError(parsed.error.message),
                });
                return;
              }

              const delta = parsed.choices?.[0]?.delta?.content;
              if (delta) {
                writer.write({ type: "text-delta", id: textId, delta });
              }
            } catch {
              // ignore malformed SSE chunks
            }
          }
        }
      } finally {
        writer.write({ type: "text-end", id: textId });
      }
    },
  });

  return createUIMessageStreamResponse({
    stream,
    consumeSseStream: consumeStream,
  });
}

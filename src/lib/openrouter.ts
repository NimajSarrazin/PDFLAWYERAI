/**
 * Client OpenRouter partagé pour les routes de chat IA.
 *
 * Variables d'environnement :
 * - `OPENROUTER_API_KEY` (requis)
 * - `OPENROUTER_CHAT_MODEL` (optionnel, défaut : openai/gpt-4o-mini)
 * - `NEXT_PUBLIC_APP_URL` (utilisé pour l'en-tête HTTP-Referer)
 */
import { createOpenRouter } from "@openrouter/ai-sdk-provider";

/** Modèle par défaut si OPENROUTER_CHAT_MODEL n'est pas défini. */
export const DEFAULT_CHAT_MODEL = "openai/gpt-4o-mini";

/** Retourne le modèle configuré ou le modèle par défaut. */
export function getOpenRouterChatModel(): string {  return process.env.OPENROUTER_CHAT_MODEL?.trim() || DEFAULT_CHAT_MODEL;
}

/** Instancie le client OpenRouter avec les en-têtes requis par l'API. */
export function getOpenRouterClient() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY not configured");
  }

  return createOpenRouter({
    apiKey,
    headers: {
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
      "X-Title": "PDF Lawyer AI",
    },
  });
}

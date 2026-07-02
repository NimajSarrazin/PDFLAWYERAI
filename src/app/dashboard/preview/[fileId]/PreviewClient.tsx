"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { Document, Page } from "@/lib/pdfjs-client";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { useQueryClient, useFileProcessed, useChatHistory, queryKeys } from "@/hooks/use-api";
import { Button } from "@/Components/ui/button";
import { Input } from "@/Components/ui/input";
import { LawyerAiThinkingBubble } from "@/Components/LawyerAiThinking";
import {
  ChevronUp,
  ChevronDown,
  Loader2,
  Send,
  ArrowLeft,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatOpenRouterError } from "@/lib/openrouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { getTranslations, type Locale } from "@/lib/i18n";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.25;

function formatChatErrorMessage(message: string, locale: Locale): string {
  if (/maximum update depth/i.test(message)) {
    return getTranslations(locale)("dashboard.chat.pageLoadErrorReloadHint");
  }
  return formatOpenRouterError(message);
}

export default function PreviewClient({
  fileId,
  fileName,
  pdfUrl,
}: {
  fileId: string;
  fileName: string;
  pdfUrl: string;
}) {
  const { locale } = useLanguage();
  const t = useMemo(() => getTranslations(locale), [locale]);
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const pdfViewerRef = useRef<HTMLDivElement>(null);
  const [processing, setProcessing] = useState(false);
  const [processDone, setProcessDone] = useState(false);
  const [processError, setProcessError] = useState<string | null>(null);
  const [indexedChunks, setIndexedChunks] = useState(0);
  const queryClient = useQueryClient();
  const { data: processed } = useFileProcessed(fileId);
  const { data: chatData } = useChatHistory(fileId);

  const [chatLimitError, setChatLimitError] = useState<string | null>(null);
  const historyLoadedRef = useRef(false);
  const indexAttemptRef = useRef<string | null>(null);

  const chatTransport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: { fileId, locale },
        credentials: "include",
      }),
    [fileId, locale]
  );

  const handleChatError = useCallback(
    (error: Error) => {
      setChatLimitError(
        formatChatErrorMessage(error.message, locale) ||
          getTranslations(locale)("dashboard.chat.connectionError")
      );
    },
    [locale]
  );

  const handleChatFinish = useCallback(() => {
    setChatLimitError(null);
    void queryClient.invalidateQueries({ queryKey: queryKeys.chat.history(fileId) });
  }, [fileId, queryClient]);

  const { messages, sendMessage, status, setMessages, error: chatError } = useChat({
    id: fileId,
    transport: chatTransport,
    onError: handleChatError,
    onFinish: handleChatFinish,
  });

  const [input, setInput] = useState("");
  const historyMessageCount = chatData?.messages?.length ?? 0;
  const processedReady = processed?.processed === true || (processed?.chunksCount ?? 0) > 0;

  useEffect(() => {
    indexAttemptRef.current = null;
    historyLoadedRef.current = false;
    setProcessDone(false);
    setProcessError(null);
    setIndexedChunks(0);
    setProcessing(false);
    setChatLimitError(null);
    setInput("");
    setPageNumber(1);
    setNumPages(0);
  }, [fileId]);

  useEffect(() => {
    if (historyLoadedRef.current) return;
    if (historyMessageCount === 0) return;
    if (status !== "ready") return;
    if (messages.length > 0) {
      historyLoadedRef.current = true;
      return;
    }
    setMessages(chatData!.messages as unknown as UIMessage[]);
    historyLoadedRef.current = true;
  }, [historyMessageCount, chatData, setMessages, status, messages.length]);

  useEffect(() => {
    if (!processed || processError) return;

    if (processedReady) {
      setIndexedChunks(processed.chunksCount);
      setProcessDone(true);
      return;
    }

    if (indexAttemptRef.current === fileId) return;
    indexAttemptRef.current = fileId;

    let cancelled = false;
    setProcessing(true);
    setProcessError(null);

    void (async () => {
      try {
        const res = await fetch(`/api/pdf/${fileId}/process`, {
          method: "POST",
          credentials: "include",
        });
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;

        if (res.ok) {
          setIndexedChunks(
            typeof json.chunksCount === "number" ? json.chunksCount : 0
          );
          setProcessDone(true);
          await queryClient.invalidateQueries({
            queryKey: queryKeys.pdf.processed(fileId),
          });
        } else {
          setProcessError(json.error || getTranslations(locale)("dashboard.chat.indexingFailed"));
        }
      } catch {
        if (!cancelled) {
          setProcessError(getTranslations(locale)("dashboard.chat.connectionError"));
        }
      } finally {
        if (!cancelled) setProcessing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [fileId, processed?.processed, processed?.chunksCount, processError, queryClient, locale]);

  const chatUsage = chatData?.usage;
  const questionsRemaining = chatUsage?.questionsRemaining;
  const canAskMore = chatUsage?.canAsk ?? true;
  const displayChatError = chatLimitError ?? (chatError?.message
    ? formatChatErrorMessage(chatError.message, locale)
    : null);

  const lastMessage = messages[messages.length - 1];
  const assistantHasContent =
    lastMessage?.role === "assistant" &&
    lastMessage.parts?.some(
      (part) =>
        part.type === "text" &&
        typeof part.text === "string" &&
        part.text.trim().length > 0
    );
  const isChatBusy = status === "submitted" || status === "streaming";
  const isThinking = isChatBusy && !assistantHasContent;

  const onDocumentLoadSuccess = useCallback(({ numPages: pages }: { numPages: number }) => {
    setNumPages(pages);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = pdfViewerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  const zoomIn = () => setScale((s) => Math.min(MAX_ZOOM, s + ZOOM_STEP));
  const zoomOut = () => setScale((s) => Math.max(MIN_ZOOM, s - ZOOM_STEP));

  const chatReady = processDone || indexedChunks > 0;

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      <header className="flex shrink-0 items-center gap-3 border-b border-border bg-background px-4 py-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <h1 className="truncate text-sm font-medium">{fileName}</h1>
        {!chatReady && (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {processError ? (
              <span className="text-destructive">{processError}</span>
            ) : processing ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {t("dashboard.chat.indexingInProgress")}
              </>
            ) : (
              t("dashboard.chat.preparingAi")
            )}
          </span>
        )}
      </header>

      <div className="flex flex-1 min-h-0">
        <div
          ref={pdfViewerRef}
          className="flex w-1/2 flex-col border-r border-border bg-muted/30"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-3 py-2">
            <div className="flex items-center gap-1">
              {numPages > 0 && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    disabled={pageNumber <= 1}
                    onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                    aria-label={t("dashboard.chat.previousPage")}
                  >
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                  <span className="min-w-16 text-center text-sm tabular-nums">
                    {pageNumber} / {numPages}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    disabled={pageNumber >= numPages}
                    onClick={() => setPageNumber((p) => Math.min(numPages, p + 1))}
                    aria-label={t("dashboard.chat.nextPage")}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
            <div className="flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                disabled={scale <= MIN_ZOOM}
                onClick={zoomOut}
                aria-label={t("dashboard.chat.zoomOut")}
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="min-w-14 text-center text-sm tabular-nums">
                {Math.round(scale * 100)}%
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                disabled={scale >= MAX_ZOOM}
                onClick={zoomIn}
                aria-label={t("dashboard.chat.zoomIn")}
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex items-center">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? t("dashboard.chat.exitFullscreen") : t("dashboard.chat.enterFullscreen")}
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
          <div className="flex flex-1 overflow-auto justify-center p-4">
            {pdfUrl ? (
              <Document
                file={pdfUrl}
                onLoadSuccess={onDocumentLoadSuccess}
                loading={
                  <div className="flex items-center justify-center py-24">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                }
                error={
                  <div className="py-12 text-center text-sm text-destructive">
                    {t("dashboard.chat.pdfLoadError")}
                  </div>
                }
              >
                <Page
                  pageNumber={pageNumber}
                  scale={scale}
                  renderTextLayer
                  renderAnnotationLayer
                  className="shadow-lg"
                />
              </Document>
            ) : (
              <div className="py-12 text-center text-sm text-muted-foreground">
                {t("dashboard.chat.documentUrlUnavailable")}
              </div>
            )}
          </div>
        </div>

        <div className="flex w-1/2 flex-col bg-background">
          <div className="flex flex-1 flex-col overflow-hidden">
            {chatUsage && (
              <div className="shrink-0 border-b border-border px-4 py-2 text-xs text-muted-foreground">
                {questionsRemaining === null
                  ? t("dashboard.chat.questionsUnlimited")
                  : t("dashboard.chat.questionsRemaining", {
                      remaining: questionsRemaining ?? 0,
                      max: chatUsage.maxQuestionsPerDocument ?? 0,
                    })}
              </div>
            )}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex justify-start">
                <div className="flex max-w-[85%] flex-col gap-1">
                  <span className="text-xs font-medium text-muted-foreground">
                    Lawyer AI
                  </span>
                  <div className="rounded-2xl rounded-tl-sm bg-primary/10 px-4 py-3 text-sm text-foreground">
                    {chatReady ? (
                      t("dashboard.chat.assistantWelcome")
                    ) : (
                      <>{t("dashboard.chat.waitingIndexing")}</>
                    )}
                  </div>
                </div>
              </div>

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div className="flex max-w-[85%] flex-col gap-1">
                    <span
                      className={cn(
                        "text-xs font-medium text-muted-foreground",
                        msg.role === "user" && "text-right"
                      )}
                    >
                      {msg.role === "user" ? t("dashboard.chat.you") : "Lawyer AI"}
                    </span>
                    <div
                      className={cn(
                        "rounded-2xl px-4 py-3 text-sm",
                        msg.role === "user"
                          ? "rounded-tr-sm bg-primary text-primary-foreground"
                          : "rounded-tl-sm bg-muted"
                      )}
                    >
                      {msg.parts?.map((part, i) =>
                        part.type === "text" ? (
                          <span
                            key={`${msg.id}-${i}`}
                            className="whitespace-pre-wrap"
                          >
                            {part.text}
                          </span>
                        ) : null
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {isThinking && (
                <div className="flex justify-start">
                  <div className="flex max-w-[85%] flex-col gap-1">
                    <span className="text-xs font-medium text-muted-foreground">
                      Lawyer AI
                    </span>
                    <LawyerAiThinkingBubble />
                  </div>
                </div>
              )}
            </div>

            <form
              className="shrink-0 border-t border-border p-3"
              onSubmit={(e) => {
                e.preventDefault();
                const text = input.trim();
                if (!text || !chatReady || isChatBusy || !canAskMore) return;
                setChatLimitError(null);
                sendMessage({ text });
                setInput("");
              }}
            >
              {(displayChatError || !canAskMore) && (
                <p className="mb-2 text-xs text-destructive">
                  {displayChatError ?? t("dashboard.chat.questionLimitReached")}
                </p>
              )}
              <div className="flex gap-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    canAskMore
                      ? t("dashboard.chat.inputPlaceholder")
                      : t("dashboard.chat.inputPlaceholderLimitReached")
                  }
                  disabled={!chatReady || isChatBusy || !canAskMore}
                  className="flex-1"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={!chatReady || isChatBusy || !input.trim() || !canAskMore}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

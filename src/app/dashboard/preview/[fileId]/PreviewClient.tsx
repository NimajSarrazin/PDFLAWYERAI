"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { trpc } from "@/app/_trpc/clients";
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

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.25;

const ASSISTANT_WELCOME =
  "Bonjour, je suis Lawyer AI, votre assistant juridique. J'analyse vos documents et vous fournis une analyse structurée : faits, droit applicable, risques, forces/faiblesses et actions recommandées. Posez-moi vos questions sur ce document.";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

export default function PreviewClient({
  fileId,
  fileName,
  pdfUrl,
}: {
  fileId: string;
  fileName: string;
  pdfUrl: string;
}) {
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const pdfViewerRef = useRef<HTMLDivElement>(null);
  const [processing, setProcessing] = useState(false);
  const [processDone, setProcessDone] = useState(false);
  const [processError, setProcessError] = useState<string | null>(null);
  const [indexedChunks, setIndexedChunks] = useState(0);
  const utils = trpc.useUtils();
  const { data: processed } = trpc.getFileProcessed.useQuery(
    { id: fileId },
    { refetchOnWindowFocus: false }
  );

  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: { fileId },
      credentials: "include",
    }),
  });

  const [input, setInput] = useState("");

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

  const startProcessing = useCallback(async () => {
    if (processing) return;
    setProcessing(true);
    setProcessError(null);
    try {
      const res = await fetch(`/api/files/${fileId}/process`, {
        method: "POST",
        credentials: "include",
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        if (typeof json.chunksCount === "number" && json.chunksCount === 0) {
          setProcessError(
            "Aucun texte n'a pu être extrait de ce PDF (document scanné ou image)."
          );
          return;
        }
        setIndexedChunks(
          typeof json.chunksCount === "number" ? json.chunksCount : 0
        );
        setProcessDone(true);
        await utils.getFileProcessed.invalidate({ id: fileId });
      } else {
        setProcessError(json.error || "Indexation échouée");
      }
    } catch {
      setProcessError("Erreur de connexion");
    } finally {
      setProcessing(false);
    }
  }, [fileId, processing, utils]);

  useEffect(() => {
    if (processed?.chunksCount) {
      setIndexedChunks(processed.chunksCount);
    }
  }, [processed?.chunksCount]);

  useEffect(() => {
    if (processError) return;
    if (processed?.processed === false && !processDone && !processing) {
      startProcessing();
    } else if (processed?.processed) {
      setProcessDone(true);
    }
  }, [processed?.processed, processDone, processing, processError, startProcessing]);

  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
  };

  const toggleFullscreen = useCallback(() => {
    const el = pdfViewerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => { });
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => { });
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  const zoomIn = () => setScale((s) => Math.min(MAX_ZOOM, s + ZOOM_STEP));
  const zoomOut = () => setScale((s) => Math.max(MIN_ZOOM, s - ZOOM_STEP));

  const chatReady = indexedChunks > 0;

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
                Indexation en cours…
              </>
            ) : (
              "Préparation de l'IA…"
            )}
          </span>
        )}
      </header>

      <div className="flex flex-1 min-h-0">
        {/* PDF Viewer - Left */}
        <div
          ref={pdfViewerRef}
          className="flex w-1/2 flex-col border-r border-border bg-muted/30"
        >
          {/* Barre d'outils PDF en haut : pagination, zoom, plein écran */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-3 py-2">
            {/* Pagination (gauche) */}
            <div className="flex items-center gap-1">
              {numPages > 0 && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    disabled={pageNumber <= 1}
                    onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                    aria-label="Page précédente"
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
                    aria-label="Page suivante"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
            {/* Zoom (centre) */}
            <div className="flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                disabled={scale <= MIN_ZOOM}
                onClick={zoomOut}
                aria-label="Réduire"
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
                aria-label="Agrandir"
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
            </div>
            {/* Plein écran (droite) */}
            <div className="flex items-center">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? "Quitter le plein écran" : "Plein écran"}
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
                    Impossible de charger le PDF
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
                URL du document non disponible
              </div>
            )}
          </div>
        </div>

        {/* Chat Assistant - Right */}
        <div className="flex w-1/2 flex-col bg-background">
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Bulle d'accueil Assistant */}
              <div className="flex justify-start">
                <div className="flex max-w-[85%] flex-col gap-1">
                  <span className="text-xs font-medium text-muted-foreground">
                    Lawyer AI
                  </span>
                  <div className="rounded-2xl rounded-tl-sm bg-primary/10 px-4 py-3 text-sm text-foreground">
                    {chatReady ? (
                      ASSISTANT_WELCOME
                    ) : (
                      <>En attente de l&apos;indexation du document…</>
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
                      {msg.role === "user" ? "Vous" : "Lawyer AI"}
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
                const t = input.trim();
                if (!t || !chatReady || isChatBusy) return;
                sendMessage({ text: t });
                setInput("");
              }}
            >
              <div className="flex gap-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="En quoi puis-je vous aider ?"
                  disabled={!chatReady || isChatBusy}
                  className="flex-1"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={!chatReady || isChatBusy || !input.trim()}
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

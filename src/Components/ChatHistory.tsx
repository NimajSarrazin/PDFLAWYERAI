"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useChatConversations,
  useDeleteChatHistory,
  isUnauthorizedError,
} from "@/hooks/use-api";
import { Button } from "@/Components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/Components/ui/card";
import {
  MessageSquare,
  Trash2,
  Loader2,
  Inbox,
  Eye,
} from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { getTranslations } from "@/lib/i18n";
import { formatFileDate } from "@/lib/format";

export default function ChatHistory() {
  const { locale } = useLanguage();
  const t = getTranslations(locale);
  const router = useRouter();
  const { data, isLoading, isError, error } = useChatConversations();
  const deleteHistory = useDeleteChatHistory();

  useEffect(() => {
    if (isError && isUnauthorizedError(error)) {
      router.push("/sign-in");
    }
  }, [isError, error, router]);

  const conversations = data?.conversations ?? [];

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 md:p-10">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          {t("dashboard.historyPage.title")}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {t("dashboard.historyPage.subtitle")}
        </p>
      </div>

      <section>
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : !conversations.length ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Inbox className="mb-3 h-12 w-12 text-muted-foreground" />
              <p className="text-muted-foreground">
                {t("dashboard.historyPage.emptyTitle")}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("dashboard.historyPage.emptySubtitle")}
              </p>
            </CardContent>
          </Card>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {conversations.map((conversation) => (
              <li key={conversation.fileId}>
                <Card className="flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
                  <CardHeader className="flex flex-row items-start gap-3 pb-2">
                    <div className="rounded-lg bg-primary/10 p-2">
                      <MessageSquare className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <CardTitle className="truncate text-base font-medium">
                        {conversation.fileName}
                      </CardTitle>
                      <CardDescription className="mt-0.5 text-xs">
                        {t("dashboard.historyPage.messageCount").replace(
                          "{count}",
                          String(conversation.messageCount)
                        )}{" "}
                        •{" "}
                        {formatFileDate(conversation.lastMessageAt, locale)}
                      </CardDescription>
                    </div>
                  </CardHeader>
                  {conversation.lastMessagePreview && (
                    <CardContent className="pb-2 pt-0">
                      <p className="line-clamp-2 text-sm text-muted-foreground">
                        {conversation.lastMessagePreview}
                      </p>
                    </CardContent>
                  )}
                  <CardContent className="mt-auto flex flex-row items-center gap-2 pt-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-foreground hover:bg-muted"
                      asChild
                    >
                      <Link
                        href={`/dashboard/preview/${conversation.fileId}`}
                        title={t("dashboard.historyPage.openChat")}
                      >
                        <Eye className="mr-1.5 h-4 w-4" />
                        {t("dashboard.historyPage.openChat")}
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => deleteHistory.mutate(conversation.fileId)}
                      disabled={deleteHistory.isPending}
                    >
                      {deleteHistory.isPending &&
                      deleteHistory.variables === conversation.fileId ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Trash2 className="mr-1.5 h-4 w-4" />
                          {t("dashboard.historyPage.delete")}
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

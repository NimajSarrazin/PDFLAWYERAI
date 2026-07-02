"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export { useQueryClient };
import { api, ApiError } from "@/lib/api-client";

export const queryKeys = {
  upload: {
    list: ["upload", "list"] as const,
    usage: ["upload", "usage"] as const,
  },
  pdf: {
    processed: (fileId: string) => ["pdf", "processed", fileId] as const,
  },
  chat: {
    conversations: ["chat", "conversations"] as const,
    history: (fileId: string) => ["chat", "history", fileId] as const,
  },
  user: {
    sync: ["user", "sync"] as const,
  },
};

export function useFiles() {
  return useQuery({
    queryKey: queryKeys.upload.list,
    queryFn: () => api.upload.list(),
  });
}

export function useUploadUsage() {
  return useQuery({
    queryKey: queryKeys.upload.usage,
    queryFn: () => api.upload.usage(),
  });
}

export function useDeleteFile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.upload.delete(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["upload"] });
    },
  });
}

export function useFileProcessed(fileId: string) {
  return useQuery({
    queryKey: queryKeys.pdf.processed(fileId),
    queryFn: () => api.pdf.processed(fileId),
    refetchOnWindowFocus: false,
  });
}

export function useChatHistory(fileId: string) {
  return useQuery({
    queryKey: queryKeys.chat.history(fileId),
    queryFn: () => api.chat.history(fileId),
    refetchOnWindowFocus: false,
  });
}

export function useChatConversations() {
  return useQuery({
    queryKey: queryKeys.chat.conversations,
    queryFn: () => api.chat.conversations(),
  });
}

export function useDeleteChatHistory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (fileId: string) => api.chat.deleteHistory(fileId),
    onSuccess: (_data, fileId) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.conversations });
      void queryClient.invalidateQueries({ queryKey: queryKeys.chat.history(fileId) });
    },
  });
}

export function useUserSync(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.user.sync,
    queryFn: () => api.user.sync(),
    retry: true,
    retryDelay: 500,
    enabled: options?.enabled ?? true,
  });
}

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

export { ApiError };

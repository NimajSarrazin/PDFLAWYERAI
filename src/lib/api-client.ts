export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { credentials: "include", ...init });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(
      res.status,
      (json.error as string) || "Request failed",
      json.code as string | undefined
    );
  }
  return json as T;
}

export type DashboardFile = {
  id: string;
  name: string;
  userId: string;
  key: string;
  size: number;
  createdAt: string;
  url?: string;
};

export type UploadUsage = {
  planTier: string;
  planName: string;
  maxFileSizeBytes: number;
  maxFileSizeLabel: string;
  maxUploadsPerMonth: number | null;
  uploadsThisMonth: number;
  uploadsRemaining: number | null;
  totalDocuments: number;
  canUpload: boolean;
};

export type FileProcessedStatus = {
  processed: boolean;
  chunksCount: number;
};

export type ChatHistoryResponse = {
  messages: unknown[];
  usage: {
    questionsAsked: number;
    questionsRemaining: number | null;
    maxQuestionsPerDocument: number | null;
    canAsk: boolean;
  };
};

export type ChatConversation = {
  fileId: string;
  fileName: string;
  messageCount: number;
  lastMessageAt: string;
  lastMessagePreview: string | null;
};

export type ChatConversationsResponse = {
  conversations: ChatConversation[];
};

export const api = {
  user: {
    sync: () => apiFetch<{ success: boolean }>("/api/user/sync", { method: "POST" }),
    me: () => apiFetch<{ id: string; email: string }>("/api/user/me"),
  },
  upload: {
    list: () => apiFetch<DashboardFile[]>("/api/upload"),
    usage: () => apiFetch<UploadUsage>("/api/upload/usage"),
    delete: (id: string) =>
      apiFetch<{ success: boolean }>(`/api/upload/${id}`, { method: "DELETE" }),
    prepare: (fileName: string, fileSize: number) =>
      apiFetch<{
        direct: boolean;
        key: string;
        fileName: string;
        signedUrl?: string;
        token?: string;
      }>("/api/upload/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName, fileSize }),
      }),
    complete: (key: string, fileName: string, fileSize: number) =>
      apiFetch<{ success: boolean; warning?: string }>("/api/upload/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, fileName, fileSize }),
      }),
    direct: (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return apiFetch<{ success: boolean; warning?: string }>("/api/upload", {
        method: "POST",
        body: form,
      });
    },
  },
  pdf: {
    processed: (fileId: string) =>
      apiFetch<FileProcessedStatus>(`/api/pdf/${fileId}/processed`),
    process: (fileId: string) =>
      apiFetch<{ success: boolean; chunksCount: number }>(`/api/pdf/${fileId}/process`, {
        method: "POST",
      }),
  },
  chat: {
    conversations: () =>
      apiFetch<ChatConversationsResponse>("/api/chat/conversations"),
    history: (fileId: string) =>
      apiFetch<ChatHistoryResponse>(`/api/chat/${fileId}/history`),
    deleteHistory: (fileId: string) =>
      apiFetch<{ success: boolean }>(`/api/chat/${fileId}/history`, {
        method: "DELETE",
      }),
  },
  subscription: {
    checkout: (planId: string) =>
      apiFetch<{ url: string }>("/api/subscription/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      }),
  },
};

export async function uploadViaSignedUrl(
  file: File
): Promise<{ error?: string; warning?: string }> {
  try {
    const prepare = await api.upload.prepare(file.name, file.size);
    if (prepare.direct) {
      const result = await api.upload.direct(file);
      return { warning: result.warning };
    }

    const putRes = await fetch(prepare.signedUrl!, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": "application/pdf" },
    });
    if (!putRes.ok) return { error: "Upload failed" };

    const complete = await api.upload.complete(prepare.key, prepare.fileName, file.size);
    return { warning: complete.warning };
  } catch (err) {
    if (err instanceof ApiError) return { error: err.message };
    return { error: "Upload failed" };
  }
}

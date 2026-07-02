import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { NextResponse } from "next/server";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function requireAuth(): Promise<{ id: string; email?: string | null }> {
  const { getUser } = await getKindeServerSession();
  const user = await getUser();
  if (!user?.id) throw new ApiError(401, "Unauthorized", "UNAUTHORIZED");
  return { id: user.id, email: user.email };
}

export async function requireDbUser(): Promise<{ id: string; email: string }> {
  const auth = await requireAuth();
  const { ensureDbUser } = await import("@/lib/services/user");
  const dbUser = await ensureDbUser(auth.id, auth.email);
  return { id: dbUser.id, email: dbUser.email };
}

export function handleApiError(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.status }
    );
  }
  console.error(err);
  const message =
    process.env.NODE_ENV === "development" && err instanceof Error
      ? err.message
      : "Internal server error";
  return NextResponse.json({ error: message }, { status: 500 });
}

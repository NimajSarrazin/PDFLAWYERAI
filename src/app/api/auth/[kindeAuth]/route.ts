import { handleAuth } from "@kinde-oss/kinde-auth-nextjs/server";

const authHandler = handleAuth();

export async function GET(req: Request, ctx: { params: Promise<{ kindeAuth: string }> }) {
  return authHandler(req, ctx);
}

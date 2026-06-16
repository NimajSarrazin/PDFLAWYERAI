import { handleAuth } from "@kinde-oss/kinde-auth-nextjs/server";

const authHandler = handleAuth();

export async function GET(
  req: Request,
  ctx: { params: Promise<{ kindeAuth: string }> }
) {
  const params = await ctx.params;

  // #region agent log
  fetch("http://127.0.0.1:7770/ingest/50047110-601b-4aac-a471-b9a9b92c8f16", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "b8bb01",
    },
    body: JSON.stringify({
      sessionId: "b8bb01",
      runId: "pre-fix",
      hypothesisId: "H1-H3",
      location: "api/auth/[kindeAuth]/route.ts:GET",
      message: "Kinde auth handler invoked",
      data: {
        kindeAuth: params.kindeAuth,
        requestHost: new URL(req.url).host,
        kindeSiteUrl: process.env.KINDE_SITE_URL ?? null,
        kindePostLogin: process.env.KINDE_POST_LOGIN_REDIRECT_URL ?? null,
        vercel: process.env.VERCEL === "1",
      },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion

  return authHandler(req, ctx);
}

import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { DashboardSidebar } from "@/Components/DashboardSidebar";

function isRedirectError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "digest" in err &&
    typeof (err as { digest?: string }).digest === "string" &&
    (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
  );
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  try {
    const { getUser } = await getKindeServerSession();
    const user = await getUser();
    if (!user || !user.id) redirect("/auth-callback?origin=dashboard");

    const dbUser = await db.user.findFirst({
      where: { id: user.id },
    });
    if (!dbUser) redirect("/auth-callback?origin=dashboard");

    return (
      <div className="flex min-h-[calc(100vh-3.5rem)]">
        <DashboardSidebar
          user={{
            id: user.id,
            email: user.email ?? null,
            given_name: user.given_name ?? null,
            family_name: user.family_name ?? null,
          }}
        />
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    );
  } catch (err) {
    if (isRedirectError(err)) throw err;
    console.error("[dashboard layout]", err);
    redirect("/auth-callback?origin=dashboard");
  }
}

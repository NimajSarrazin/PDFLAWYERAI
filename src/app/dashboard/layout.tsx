import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { DashboardSidebar } from "@/Components/DashboardSidebar";

const LOGIN_URL = "/sign-in";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { getUser } = await getKindeServerSession();
  const user = await getUser();
  if (!user || !user.id) redirect(LOGIN_URL);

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
}

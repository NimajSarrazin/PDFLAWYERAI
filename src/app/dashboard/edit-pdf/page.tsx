import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/db";
import EditPdfClient from "./EditPdfClient";
import { isLifetimeSubscriber } from "@/lib/permissions";

export default async function EditPdfPage() {
  const { getUser } = await getKindeServerSession();
  const user = await getUser();
  if (!user?.id) redirect("/sign-in");

  const canEdit = await isLifetimeSubscriber(user.id);
  if (!canEdit) redirect("/checkout?plan=lifetime");

  const files = await db.file.findMany({
    where: { userId: user.id, deletedAt: null },
    select: { id: true, name: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return <EditPdfClient files={files} />;
}

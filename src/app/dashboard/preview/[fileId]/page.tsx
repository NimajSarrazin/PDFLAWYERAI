import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/db";
import PreviewClientWrapper from "./PreviewClientWrapper";

export default async function PreviewPage({
  params,
}: {
  params: Promise<{ fileId: string }>;
}) {
  const { getUser } = await getKindeServerSession();
  const user = await getUser();
  if (!user?.id) redirect("/auth-callback?origin=dashboard");

  const { fileId } = await params;

  const file = await db.file.findFirst({
    where: { id: fileId, userId: user.id },
  });
  if (!file) redirect("/dashboard");

  const pdfUrl = `/api/files/${file.id}/pdf`;

  return (
    <PreviewClientWrapper
      fileId={file.id}
      fileName={file.name}
      pdfUrl={pdfUrl}
    />
  );
}

import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { supabaseAdmin } from "@/lib/supabase";
import { indexPdf } from "@/lib/rag";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  try {
    const { getUser } = await getKindeServerSession();
    const user = await getUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { fileId } = await params;

    const file = await db.file.findFirst({
      where: { id: fileId, userId: user.id, deletedAt: null },
    });
    if (!file) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const storage = supabaseAdmin;
    if (!storage) {
      return NextResponse.json(
        { error: "Storage not configured" },
        { status: 500 }
      );
    }

    const { data: blob, error } = await storage.storage
      .from("files")
      .download(file.key);

    if (error || !blob) {
      return NextResponse.json(
        { error: "Could not download file" },
        { status: 500 }
      );
    }

    const buffer = Buffer.from(await blob.arrayBuffer());

    const chunksCount = await indexPdf(fileId, buffer);

    return NextResponse.json({ success: true, chunksCount });
  } catch (err) {
    console.error("[process]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Processing failed" },
      { status: 500 }
    );
  }
}

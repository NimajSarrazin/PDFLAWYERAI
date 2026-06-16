import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { supabaseAdmin } from "@/lib/supabase";

/**
 * GET /api/files/[fileId]/pdf
 * Serves the PDF file server-side so the browser loads it same-origin (avoids CORS).
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  try {
    const { getUser } = await getKindeServerSession();
    const user = await getUser();
    if (!user?.id) {
      return new NextResponse(null, { status: 401 });
    }

    const { fileId } = await params;

    const file = await db.file.findFirst({
      where: { id: fileId, userId: user.id, deletedAt: null },
    });
    if (!file) {
      return new NextResponse(null, { status: 404 });
    }

    const storage = supabaseAdmin;
    if (!storage) {
      return new NextResponse("Storage not configured", { status: 503 });
    }

    const { data: blob, error } = await storage.storage
      .from("files")
      .download(file.key);

    if (error || !blob) {
      return new NextResponse("Could not download file", { status: 500 });
    }

    const buffer = Buffer.from(await blob.arrayBuffer());

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${encodeURIComponent(file.name)}"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (err) {
    console.error("[pdf]", err);
    return new NextResponse(null, { status: 500 });
  }
}

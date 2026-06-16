import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { NextResponse } from "next/server";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { validateUpload } from "@/lib/subscription";

const BUCKET = "files";

function sanitize(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 200);
}

export async function POST(req: Request) {
  try {
    const { getUser } = await getKindeServerSession();
    const user = await getUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as { fileName?: string; fileSize?: number };
    const fileName = body.fileName?.trim();
    const fileSize = body.fileSize;

    if (!fileName || typeof fileSize !== "number" || fileSize <= 0) {
      return NextResponse.json(
        { error: "fileName and fileSize are required" },
        { status: 400 }
      );
    }

    if (!fileName.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { error: "Only PDF files are allowed" },
        { status: 400 }
      );
    }

    const validation = await validateUpload(user.id, fileSize);
    if (!validation.ok) {
      return NextResponse.json(
        { error: validation.error, code: validation.code },
        { status: 400 }
      );
    }

    const safeName = sanitize(fileName) || "document.pdf";
    const key = `${user.id}/${Date.now()}-${safeName}`;

    const storageClient = supabaseAdmin ?? supabase;
    if (!storageClient) {
      return NextResponse.json({
        direct: true,
        key,
        fileName,
      });
    }

    const { data, error } = await storageClient.storage
      .from(BUCKET)
      .createSignedUploadUrl(key);

    if (error || !data) {
      console.error("[upload/prepare] Signed URL error:", error);
      return NextResponse.json(
        { error: "Could not prepare upload" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      direct: false,
      signedUrl: data.signedUrl,
      token: data.token,
      key,
      fileName,
    });
  } catch (e) {
    console.error("[upload/prepare]", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Prepare failed" },
      { status: 500 }
    );
  }
}

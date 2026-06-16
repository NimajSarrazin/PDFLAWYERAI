import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { NextResponse } from "next/server";
import { db } from "@/db";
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

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No file or invalid file" },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { error: "Only PDF files are allowed" },
        { status: 400 }
      );
    }

    const validation = await validateUpload(user.id, file.size);
    if (!validation.ok) {
      return NextResponse.json(
        { error: validation.error, code: validation.code },
        { status: 400 }
      );
    }

    const safeName = sanitize(file.name) || "document.pdf";
    const key = `${user.id}/${Date.now()}-${safeName}`;

    const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
    const storageClient = supabaseAdmin ?? supabase;

    if (!storageClient) {
      // No Supabase: save metadata only (e.g. for local dev without storage)
      const created = await db.file.create({
        data: {
          userId: user.id,
          name: file.name,
          key,
          size: file.size,
          url: "", // no storage URL when Supabase is not configured
        },
      });
      return NextResponse.json({
        success: true,
        file: { id: created.id, name: created.name, key: created.key },
      });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadError } = await storageClient.storage
      .from(BUCKET)
      .upload(key, buffer, {
        contentType: "application/pdf",
        upsert: false,
      });

    let publicUrl = "";
    if (uploadError) {
      const msg = uploadError.message ?? "";
      const isNetworkError =
        msg.includes("fetch failed") ||
        (uploadError as Error & { cause?: Error })?.cause?.message?.includes("ENOTFOUND");
      const isInvalidJwt = msg.includes("Invalid Compact JWS") || msg.includes("JWT");
      if (isNetworkError) {
        // Supabase URL unreachable (wrong URL, typo, or offline) – save metadata only
        console.warn("[upload] Supabase storage unreachable, saving metadata only:", msg);
        publicUrl = "";
      } else if (isInvalidJwt) {
        console.error("[upload] Supabase JWT error:", uploadError);
        return NextResponse.json(
          {
            error:
              "Invalid Supabase anon key. Check NEXT_PUBLIC_SUPABASE_ANON_KEY in .env: use the anon public key from Supabase → Settings → API (no quotes, no newlines).",
          },
          { status: 500 }
        );
      } else {
        console.error("[upload] Supabase error:", uploadError);
        return NextResponse.json(
          { error: "Upload failed: " + msg },
          { status: 500 }
        );
      }
    } else {
      publicUrl =
        supabaseUrl &&
        `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${BUCKET}/${key}`;
    }

    const created = await db.file.create({
      data: {
        userId: user.id,
        name: file.name,
        key,
        size: file.size,
        url: publicUrl || "",
      },
    });

    return NextResponse.json({
      success: true,
      file: { id: created.id, name: created.name, key: created.key },
      warning: publicUrl ? undefined : "File saved but storage unavailable. Check NEXT_PUBLIC_SUPABASE_URL in .env (use the same project as DATABASE_URL).",
    });
  } catch (e) {
    console.error("[upload]", e);
    const message = e instanceof Error ? e.message : "Upload failed";
    const isInvalidJwt = message.includes("Invalid Compact JWS") || message.includes("JWT");
    return NextResponse.json(
      {
        error: isInvalidJwt
          ? "Invalid Supabase anon key. Check NEXT_PUBLIC_SUPABASE_ANON_KEY in .env: use the anon public key from Supabase → Settings → API (no quotes, no newlines)."
          : message,
      },
      { status: 500 }
    );
  }
}

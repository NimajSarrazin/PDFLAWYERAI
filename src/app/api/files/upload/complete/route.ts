import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { supabase, supabaseAdmin } from "@/lib/supabase";
import { validateUpload } from "@/lib/subscription";

const BUCKET = "files";

export async function POST(req: Request) {
  try {
    const { getUser } = await getKindeServerSession();
    const user = await getUser();
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      key?: string;
      fileName?: string;
      fileSize?: number;
    };

    const { key, fileName, fileSize } = body;

    if (!key || !fileName || typeof fileSize !== "number" || fileSize <= 0) {
      return NextResponse.json(
        { error: "key, fileName and fileSize are required" },
        { status: 400 }
      );
    }

    if (!key.startsWith(`${user.id}/`)) {
      return NextResponse.json({ error: "Invalid upload key" }, { status: 403 });
    }

    const validation = await validateUpload(user.id, fileSize);
    if (!validation.ok) {
      return NextResponse.json(
        { error: validation.error, code: validation.code },
        { status: 400 }
      );
    }

    const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
    const publicUrl =
      supabaseUrl &&
      `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${BUCKET}/${key}`;

    const created = await db.file.create({
      data: {
        userId: user.id,
        name: fileName,
        key,
        size: fileSize,
        url: publicUrl || "",
      },
    });

    return NextResponse.json({
      success: true,
      file: { id: created.id, name: created.name, key: created.key },
      warning: publicUrl ? undefined : "File saved but storage URL unavailable.",
    });
  } catch (e) {
    console.error("[upload/complete]", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Complete failed" },
      { status: 500 }
    );
  }
}

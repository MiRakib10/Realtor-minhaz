import path from "path";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth";

const BUCKET_NAME = "property-images";
const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8MB

const MIME_TO_EXT = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif"
};

export async function POST(request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized. Please log in as admin." },
      { status: 401 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No image file uploaded." }, { status: 400 });
    }

    const ext = MIME_TO_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WebP, or GIF images are allowed." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Image must be 8MB or smaller." },
        { status: 400 }
      );
    }

    const baseName =
      path
        .basename(file.name || "property", path.extname(file.name || ""))
        .replace(/[^a-zA-Z0-9_-]/g, "-")
        .replace(/-+/g, "-")
        .slice(0, 40) || "property";

    const filename = `${baseName}-${Date.now()}.${ext}`;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const supabase = await createSupabaseServerClient();
    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filename, buffer, {
        contentType: file.type,
        upsert: true
      });

    if (uploadError) {
      return NextResponse.json(
        { error: uploadError.message || "Storage upload failed." },
        { status: 500 }
      );
    }

    const {
      data: { publicUrl }
    } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filename);

    return NextResponse.json({ url: publicUrl, filename }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Image upload failed." }, { status: 500 });
  }
}

export async function DELETE(request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const filename = searchParams.get("filename");
  if (!filename || filename.includes("..")) {
    return NextResponse.json({ error: "Valid filename required." }, { status: 400 });
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.storage.from(BUCKET_NAME).remove([filename]);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

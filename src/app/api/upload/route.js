import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";

const UPLOADS_DIR = path.join(process.cwd(), "data", "uploads");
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
    return NextResponse.json({ error: "Unauthorized. Please log in as admin." }, { status: 401 });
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

    const baseName = path
      .basename(file.name || "property", path.extname(file.name || ""))
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 40) || "property";

    const filename = `${baseName}-${Date.now()}.${ext}`;
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    const arrayBuffer = await file.arrayBuffer();
    await fs.writeFile(path.join(UPLOADS_DIR, filename), Buffer.from(arrayBuffer));

    return NextResponse.json(
      { url: `/api/uploads/${filename}`, filename },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Image upload failed." }, { status: 500 });
  }
}

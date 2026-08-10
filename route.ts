import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { listAllBlobs, removeBlob, copyBlob, blobToken } from "@/lib/blob";

function safeName(value: string) {
  return value.replace(/[\\/:*?"<>|]/g, "_").trim().slice(0, 180) || "untitled";
}

export async function GET(request: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").toLowerCase();
  const folder = searchParams.get("folder") || "";

  let files = await listAllBlobs();
  if (folder) files = files.filter((f) => f.pathname.startsWith(folder + "/"));
  if (q) files = files.filter((f) => f.pathname.toLowerCase().includes(q));

  files.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  return NextResponse.json({ files });
}

export async function DELETE(request: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const url = String(body.url || "");
  if (!url) return NextResponse.json({ error: "URL file tidak ditemukan." }, { status: 400 });

  try {
    await removeBlob(url);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Gagal menghapus file." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const url = String(body.url || "");
  const currentPath = String(body.pathname || "");
  const newName = safeName(String(body.name || ""));

  if (!url || !currentPath || !newName) {
    return NextResponse.json({ error: "Data rename tidak lengkap." }, { status: 400 });
  }

  const parent = currentPath.includes("/") ? currentPath.slice(0, currentPath.lastIndexOf("/")) : "";
  const target = parent ? `${parent}/${newName}` : newName;

  try {
    const result = await copyBlob(url, target);
    await removeBlob(url);
    return NextResponse.json({
      success: true,
      file: {
        url: result.url,
        pathname: result.pathname,
        size: result.size,
        uploadedAt: result.uploadedAt
      }
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Gagal rename." },
      { status: 500 }
    );
  }
}

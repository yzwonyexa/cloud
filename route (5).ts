import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { blobToken } from "@/lib/blob";

export async function GET(request: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url).searchParams.get("url");
  if (!url) return NextResponse.json({ error: "URL tidak ditemukan." }, { status: 400 });

  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith(".blob.vercel-storage.com")) {
      return NextResponse.json({ error: "URL file tidak valid." }, { status: 400 });
    }

    const upstream = await fetch(url, {
      headers: { Authorization: `Bearer ${blobToken()}` },
      cache: "no-store"
    });

    if (!upstream.ok) {
      return NextResponse.json({ error: "File tidak ditemukan." }, { status: upstream.status });
    }

    const headers = new Headers();
    headers.set("Content-Type", upstream.headers.get("content-type") || "application/octet-stream");
    headers.set("Content-Disposition", "attachment");
    if (upstream.headers.get("content-length")) headers.set("Content-Length", upstream.headers.get("content-length")!);

    return new Response(upstream.body, { headers });
  } catch {
    return NextResponse.json({ error: "Download gagal." }, { status: 500 });
  }
}

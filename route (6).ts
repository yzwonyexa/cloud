import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as HandleUploadBody;

    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!(await isAuthenticated())) throw new Error("Unauthorized");

        return {
          access: "private",
          addRandomSuffix: false,
          maximumSizeInBytes: 5 * 1024 * 1024 * 1024,
          allowedContentTypes: ["*/*"],
          tokenPayload: JSON.stringify({ pathname })
        };
      },
      onUploadCompleted: async () => {}
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload gagal." },
      { status: 400 }
    );
  }
}

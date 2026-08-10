import { list, del, copy } from "@vercel/blob";

function token() {
  const value = process.env.BLOB_READ_WRITE_TOKEN;
  if (!value) throw new Error("BLOB_READ_WRITE_TOKEN is missing.");
  return value;
}

export async function listAllBlobs() {
  const blobs: Array<{
    url: string;
    pathname: string;
    size: number;
    uploadedAt: string;
  }> = [];

  let cursor: string | undefined;

  do {
    const result = await list({
      token: token(),
      cursor,
      limit: 1000
    });

    blobs.push(
      ...result.blobs.map((b) => ({
        url: b.url,
        pathname: b.pathname,
        size: b.size,
        uploadedAt: b.uploadedAt.toISOString()
      }))
    );

    cursor = result.hasMore && result.cursor ? result.cursor : undefined;
  } while (cursor);

  return blobs;
}

export async function removeBlob(url: string) {
  return del(url, { token: token() });
}

export async function copyBlob(fromUrl: string, toPathname: string) {
  return copy(fromUrl, toPathname, {
    access: "private",
    token: token()
  });
}

export function blobToken() {
  return token();
}

import client from "@/lib/apollo";
import { UPLOAD_MEDIA } from "@/graphql/magazine-operations";

export type UploadedMedia = {
  id: string;
  url: string;
  mime_type: string;
  size_bytes: number;
};

type UploadMediaResult = {
  uploadMedia: UploadedMedia;
};

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

const MAX_SIZE_BYTES = 10 * 1024 * 1024;

async function fileToBase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";

  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }

  return btoa(binary);
}

export async function uploadMediaFile(file: File): Promise<UploadedMedia> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Only JPEG, PNG, GIF, and WebP images are allowed");
  }

  if (file.size > MAX_SIZE_BYTES) {
    throw new Error("Image must be 10MB or smaller");
  }

  const { data } = await client.mutate<UploadMediaResult>({
    mutation: UPLOAD_MEDIA,
    variables: {
      input: {
        filename: file.name,
        content_type: file.type,
        data_base64: await fileToBase64(file),
      },
    },
  });

  const media = data?.uploadMedia;
  if (!media?.url) {
    throw new Error("Failed to upload image");
  }

  return media;
}

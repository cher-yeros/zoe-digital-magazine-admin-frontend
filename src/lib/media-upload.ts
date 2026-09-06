import client from "@/lib/apollo";
import {
  CONFIRM_MEDIA_UPLOAD,
  GET_MEDIA_SIGN_URL,
} from "@/graphql/magazine-operations";
import { store } from "@/redux/store";

export type UploadedMedia = {
  id: string;
  url: string;
  mime_type: string;
  size_bytes: number;
};

type MediaSignResult = {
  getMediaSignUrl: {
    upload_url: string;
    key: string;
    expires_in: number;
  };
};

type ConfirmMediaResult = {
  confirmMediaUpload: UploadedMedia;
};

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export async function uploadMediaFile(file: File): Promise<UploadedMedia> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Only JPEG, PNG, GIF, and WebP images are allowed");
  }

  if (file.size > MAX_SIZE_BYTES) {
    throw new Error("Image must be 10MB or smaller");
  }

  const { data: signData } = await client.mutate<MediaSignResult>({
    mutation: GET_MEDIA_SIGN_URL,
    variables: {
      input: {
        filename: file.name,
        content_type: file.type,
        size: file.size,
      },
    },
  });

  const signed = signData?.getMediaSignUrl;
  if (!signed?.upload_url || !signed.key) {
    throw new Error("Failed to get upload URL");
  }

  const token = store.getState().auth?.accessToken;
  const uploadResponse = await fetch(signed.upload_url, {
    method: "PUT",
    headers: {
      "Content-Type": file.type || "application/octet-stream",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: file,
  });

  if (!uploadResponse.ok) {
    const message = await uploadResponse.text().catch(() => "");
    throw new Error(message || "Failed to upload image");
  }

  const { data: confirmData } = await client.mutate<ConfirmMediaResult>({
    mutation: CONFIRM_MEDIA_UPLOAD,
    variables: {
      input: {
        key: signed.key,
        mime_type: file.type,
        size_bytes: file.size,
      },
    },
  });

  const media = confirmData?.confirmMediaUpload;
  if (!media?.url) {
    throw new Error("Failed to confirm media upload");
  }

  return media;
}

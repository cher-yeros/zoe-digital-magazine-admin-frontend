import client from "@/lib/apollo";
import { store } from "@/redux/store";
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
const GRAPHQL_URL = import.meta.env.PROD
  ? "https://zoe.shevadigitals.com/graphql"
  : "http://localhost:4000/graphql";
const API_ORIGIN = GRAPHQL_URL.replace(/\/graphql\/?$/, "");

export function assertUploadableImage(file: File) {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Only JPEG, PNG, GIF, and WebP images are allowed");
  }

  if (file.size > MAX_SIZE_BYTES) {
    throw new Error("Image must be 10MB or smaller");
  }
}

export function createLocalImagePreview(file: File) {
  return URL.createObjectURL(file);
}

export function revokeLocalImagePreview(url?: string | null) {
  if (url?.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

function getAccessToken() {
  return (
    store.getState().auth?.accessToken ||
    localStorage.getItem("access_token") ||
    sessionStorage.getItem("access_token") ||
    ""
  );
}

function authHeaders(extra?: Record<string, string>) {
  const token = getAccessToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => {
      reject(new Error("Could not read image"));
    };
    reader.readAsDataURL(file);
  });
}

async function readUploadResponse(res: Response): Promise<UploadedMedia> {
  const text = await res.text();
  let json: Partial<UploadedMedia> & { error?: string } = {};
  try {
    json = text ? (JSON.parse(text) as typeof json) : {};
  } catch {
    throw new Error(
      res.ok ? "Upload service returned an invalid response" : `Upload failed (${res.status})`,
    );
  }

  if (!res.ok || !json.url) {
    throw Object.assign(new Error(json.error || `Upload failed (${res.status})`), {
      status: res.status,
    });
  }

  return {
    id: String(json.id || ""),
    url: json.url,
    mime_type: String(json.mime_type || ""),
    size_bytes: Number(json.size_bytes || 0),
  };
}

function shouldFallback(error: unknown) {
  const status = (error as { status?: number } | undefined)?.status;
  if (!status) return true;
  return [404, 405, 406, 415, 501, 502, 503].includes(status);
}

async function uploadViaMultipart(file: File): Promise<UploadedMedia> {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch(`${API_ORIGIN}/api/media`, {
    method: "POST",
    headers: authHeaders(),
    body,
  });
  return readUploadResponse(res);
}

async function uploadViaBase64(file: File): Promise<UploadedMedia> {
  const res = await fetch(`${API_ORIGIN}/api/media/base64`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      data: await fileToBase64(file),
      filename: file.name,
      mimeType: file.type,
    }),
  });
  return readUploadResponse(res);
}

async function uploadViaGraphql(file: File): Promise<UploadedMedia> {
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

export async function uploadMediaFile(file: File): Promise<UploadedMedia> {
  assertUploadableImage(file);

  try {
    return await uploadViaMultipart(file);
  } catch (error) {
    if (!shouldFallback(error) && (error as { status?: number }).status) {
      throw error;
    }
  }

  try {
    return await uploadViaBase64(file);
  } catch (error) {
    if (!shouldFallback(error) && (error as { status?: number }).status) {
      throw error;
    }
  }

  return uploadViaGraphql(file);
}

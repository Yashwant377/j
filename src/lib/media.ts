import { api } from "./api";
import { uid } from "./utils";
import type { MediaAsset } from "@/types";

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
export const DOC_TYPES = ["application/pdf"];
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_DOC_BYTES = 10 * 1024 * 1024;

export function validateFile(file: File, allow: "image" | "any" = "any"): string | null {
  const isImg = IMAGE_TYPES.includes(file.type);
  const isDoc = DOC_TYPES.includes(file.type);
  if (allow === "image" && !isImg) return `${file.name}: only JPEG, PNG, WebP, GIF or AVIF images are allowed.`;
  if (!isImg && !isDoc) return `${file.name}: unsupported file type (${file.type || "unknown"}).`;
  if (isImg && file.size > MAX_IMAGE_BYTES) return `${file.name}: image is larger than 15 MB.`;
  if (isDoc && file.size > MAX_DOC_BYTES) return `${file.name}: document is larger than 10 MB.`;
  return null;
}

/** Client-side compression: max 1920px on the long edge, WebP @ 82%. GIFs are left untouched. */
export async function compressImage(file: File, maxDim = 1920, quality = 0.82): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, "image/webp", quality));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

interface SignResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  allowedFormats: string;
}

/** Upload to Cloudinary using a server-signed request, then register the asset in the media library. */
export async function uploadAsset(
  file: File,
  opts: { folder?: string; onProgress?: (pct: number) => void } = {},
): Promise<MediaAsset> {
  const invalid = validateFile(file);
  if (invalid) throw new Error(invalid);

  const isImg = IMAGE_TYPES.includes(file.type);
  const body: Blob = isImg ? await compressImage(file) : file;

  const sign = await api<SignResponse>("/api/admin?action=sign-upload", {
    body: { folder: opts.folder ?? "portfolio", size: body.size, type: body.type || file.type },
  });

  const fd = new FormData();
  fd.append("file", body, file.name);
  fd.append("api_key", sign.apiKey);
  fd.append("timestamp", String(sign.timestamp));
  fd.append("signature", sign.signature);
  fd.append("folder", sign.folder);
  fd.append("allowed_formats", sign.allowedFormats);

  const result = await new Promise<Record<string, unknown>>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${sign.cloudName}/auto/upload`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) opts.onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) resolve(json);
        else reject(new Error(json?.error?.message ?? "Upload failed"));
      } catch {
        reject(new Error("Upload failed"));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(fd);
  });

  const asset: MediaAsset = {
    id: uid("m"),
    url: String(result.secure_url),
    publicId: String(result.public_id),
    title: file.name.replace(/\.[^.]+$/, ""),
    kind: isImg ? "image" : "document",
    format: String(result.format ?? ""),
    bytes: Number(result.bytes ?? body.size),
    width: Number(result.width ?? 0),
    height: Number(result.height ?? 0),
    createdAt: new Date().toISOString(),
  };
  await api("/api/admin?action=media-add", { body: { asset } });
  return asset;
}

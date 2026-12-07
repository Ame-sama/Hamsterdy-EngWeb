// Cloudflare R2 (S3-compatible) storage. Files are uploaded by the browser
// straight to R2 with a presigned PUT URL; they never pass through our API.
import { randomUUID } from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export type UploadFolder = "avatars" | "videos" | "audio";

// Avatars live in a public bucket; lesson media stays private (signed reads).
const PUBLIC_FOLDERS: ReadonlySet<UploadFolder> = new Set(["avatars"]);

export const CONTENT_TYPE_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/wav": "wav",
  "audio/webm": "weba",
  "audio/ogg": "ogg",
};

const UPLOAD_URL_TTL_SEC = 10 * 60;
const READ_URL_TTL_SEC = 60 * 60;

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

let client: S3Client | null = null;

function getClient(): S3Client {
  client ??= new S3Client({
    region: "auto",
    endpoint: `https://${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: env("R2_ACCESS_KEY_ID"),
      secretAccessKey: env("R2_SECRET_ACCESS_KEY"),
    },
  });
  return client;
}

function folderOf(key: string): UploadFolder {
  return key.split("/")[0] as UploadFolder;
}

function bucketFor(folder: UploadFolder): string {
  return PUBLIC_FOLDERS.has(folder) ? env("R2_PUBLIC_BUCKET") : env("R2_PRIVATE_BUCKET");
}

/**
 * Presign a PUT for a new random key `${folder}/${ownerId}/${uuid}.${ext}`.
 * Content-Type and Content-Length are part of the signature, so the browser
 * must upload exactly the declared type and size.
 */
export async function createUploadUrl(opts: {
  folder: UploadFolder;
  ownerId: string;
  contentType: string;
  size: number;
  maxBytes: number;
}): Promise<{ uploadUrl: string; key: string; headers: Record<string, string> }> {
  const ext = CONTENT_TYPE_EXT[opts.contentType];
  if (!ext) throw new Error(`Unsupported content type: ${opts.contentType}`);
  if (opts.size <= 0 || opts.size > opts.maxBytes) throw new Error("File size out of range");

  const key = `${opts.folder}/${opts.ownerId}/${randomUUID()}.${ext}`;
  const command = new PutObjectCommand({
    Bucket: bucketFor(opts.folder),
    Key: key,
    ContentType: opts.contentType,
    ContentLength: opts.size,
  });
  const uploadUrl = await getSignedUrl(getClient(), command, {
    expiresIn: UPLOAD_URL_TTL_SEC,
    signableHeaders: new Set(["content-type", "content-length"]),
  });
  return { uploadUrl, key, headers: { "Content-Type": opts.contentType } };
}

/** Public URL for avatars; 1-hour signed GET URL for private media. */
export async function getReadUrl(key: string): Promise<string> {
  const folder = folderOf(key);
  if (PUBLIC_FOLDERS.has(folder)) {
    return `${env("R2_PUBLIC_URL").replace(/\/$/, "")}/${key}`;
  }
  return getSignedUrl(
    getClient(),
    new GetObjectCommand({ Bucket: bucketFor(folder), Key: key }),
    { expiresIn: READ_URL_TTL_SEC }
  );
}

/** Size and type of an uploaded object, or null if it does not exist. */
export async function headObject(key: string): Promise<{ size: number; contentType?: string } | null> {
  try {
    const res = await getClient().send(
      new HeadObjectCommand({ Bucket: bucketFor(folderOf(key)), Key: key })
    );
    return { size: res.ContentLength ?? 0, contentType: res.ContentType };
  } catch (err) {
    const status = (err as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
    if (status === 404) return null;
    throw err;
  }
}

export async function deleteObject(key: string): Promise<void> {
  await getClient().send(new DeleteObjectCommand({ Bucket: bucketFor(folderOf(key)), Key: key }));
}

/** Reverse of getReadUrl for public files: returns the key if the URL is ours. */
export function publicUrlToKey(url: string | null | undefined): string | null {
  const base = process.env.R2_PUBLIC_URL?.replace(/\/$/, "");
  if (!url || !base || !url.startsWith(`${base}/`)) return null;
  return url.slice(base.length + 1);
}

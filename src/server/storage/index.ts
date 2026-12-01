import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { env } from "../config/env";
import { badRequest } from "../http/errors";

/**
 * Storage abstraction. Keys are always "<schoolId>/<uuid>.<ext>" so access
 * checks can verify the tenant prefix before serving a file.
 */
export interface StorageDriver {
  put(key: string, data: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<Buffer | null>;
  delete(key: string): Promise<void>;
}

class LocalStorage implements StorageDriver {
  private root = path.resolve(env.storage.localDir);
  private resolve(key: string) {
    const p = path.resolve(this.root, key);
    if (!p.startsWith(this.root + path.sep)) throw badRequest("Invalid file key");
    return p;
  }
  async put(key: string, data: Buffer) {
    const p = this.resolve(key);
    await fs.mkdir(path.dirname(p), { recursive: true });
    await fs.writeFile(p, data);
  }
  async get(key: string) {
    try {
      return await fs.readFile(this.resolve(key));
    } catch {
      return null;
    }
  }
  async delete(key: string) {
    await fs.rm(this.resolve(key), { force: true });
  }
}

class AzureBlobStorage implements StorageDriver {
  private containerPromise = (async () => {
    const { BlobServiceClient } = await import("@azure/storage-blob");
    const svc = BlobServiceClient.fromConnectionString(env.storage.azureConnectionString);
    const container = svc.getContainerClient(env.storage.azureContainer);
    await container.createIfNotExists(); // private container (no public access)
    return container;
  })();
  async put(key: string, data: Buffer, contentType: string) {
    const c = await this.containerPromise;
    await c.getBlockBlobClient(key).uploadData(data, { blobHTTPHeaders: { blobContentType: contentType } });
  }
  async get(key: string) {
    const c = await this.containerPromise;
    try {
      return await c.getBlockBlobClient(key).downloadToBuffer();
    } catch {
      return null;
    }
  }
  async delete(key: string) {
    const c = await this.containerPromise;
    await c.getBlockBlobClient(key).deleteIfExists();
  }
}

const g = globalThis as unknown as { __storage?: StorageDriver };
export function storage(): StorageDriver {
  if (!g.__storage) {
    if (env.storage.driver === "azure") {
      if (!env.storage.azureConnectionString) throw new Error("AZURE_STORAGE_CONNECTION_STRING is not set");
      g.__storage = new AzureBlobStorage();
    } else {
      g.__storage = new LocalStorage();
    }
  }
  return g.__storage;
}

/* ------------------------------------------------------------------ */
/* Upload validation                                                   */
/* ------------------------------------------------------------------ */

const ALLOWED: Record<string, { mime: string; magic?: (b: Buffer) => boolean }> = {
  pdf: { mime: "application/pdf", magic: (b) => b.subarray(0, 5).toString() === "%PDF-" },
  png: { mime: "image/png", magic: (b) => b.readUInt32BE(0) === 0x89504e47 },
  jpg: { mime: "image/jpeg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  jpeg: { mime: "image/jpeg", magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  webp: { mime: "image/webp", magic: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP" },
  // Office Open XML files are ZIP containers
  docx: {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    magic: (b) => b.readUInt32BE(0) === 0x504b0304,
  },
  xlsx: {
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    magic: (b) => b.readUInt32BE(0) === 0x504b0304,
  },
  doc: { mime: "application/msword", magic: (b) => b.readUInt32BE(0) === 0xd0cf11e0 },
};

export interface StoredFile {
  key: string;
  name: string;
  size: number;
  mimeType: string;
}

/**
 * Validates extension, size and file signature (magic bytes) — the browser's
 * Content-Type is never trusted — then stores under a random name.
 */
export async function saveUpload(
  schoolId: string,
  file: File,
  allowed: string[] = Object.keys(ALLOWED),
): Promise<StoredFile> {
  if (file.size === 0) throw badRequest("File is empty");
  if (file.size > env.storage.maxUploadBytes) {
    throw badRequest(`File is too large (max ${Math.round(env.storage.maxUploadBytes / 1024 / 1024)} MB)`);
  }
  const ext = (file.name.split(".").pop() ?? "").toLowerCase();
  const rule = ALLOWED[ext];
  if (!rule || !allowed.includes(ext)) throw badRequest(`File type .${ext} is not allowed`);
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length < 12 || (rule.magic && !rule.magic(buf))) throw badRequest("File content does not match its type");

  const key = `${schoolId}/${randomUUID()}.${ext}`;
  await storage().put(key, buf, rule.mime);
  const safeName = file.name.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 150);
  return { key, name: safeName, size: buf.length, mimeType: rule.mime };
}

export function mimeForKey(key: string): string {
  const ext = (key.split(".").pop() ?? "").toLowerCase();
  return ALLOWED[ext]?.mime ?? "application/octet-stream";
}

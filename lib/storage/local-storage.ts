import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { env } from "@/lib/env";
import { slugify } from "@/lib/utils";

import type {
  SaveBufferInput,
  SaveTextInput,
  StorageProvider,
  StoredFileResult,
} from "@/lib/storage/types";

function normalizeFolder(folder: string) {
  return folder
    .replace(/\\/g, "/")
    .split("/")
    .filter(Boolean)
    .map((segment) => slugify(segment) || "file")
    .join("/");
}

function buildAbsolutePath(relativePath: string) {
  return path.join(process.cwd(), env.STORAGE_ROOT, relativePath);
}

async function persistFile(
  relativeFolder: string,
  fileName: string,
  payload: Buffer | string,
  mimeType: string,
): Promise<StoredFileResult> {
  const normalizedFolder = normalizeFolder(relativeFolder);
  const sanitizedFileName = fileName.replace(/\s+/g, "-");
  const relativePath = path.posix.join(normalizedFolder, sanitizedFileName);
  const absolutePath = buildAbsolutePath(relativePath);

  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, payload);

  const size = Buffer.isBuffer(payload)
    ? payload.byteLength
    : Buffer.byteLength(payload);

  return {
    storagePath: relativePath,
    publicUrl: `/${relativePath.replace(/^public\//, "")}`,
    mimeType,
    size,
  };
}

class LocalStorageProvider implements StorageProvider {
  async saveBuffer(input: SaveBufferInput) {
    return persistFile(input.folder, input.fileName, input.buffer, input.mimeType);
  }

  async saveText(input: SaveTextInput) {
    return persistFile(input.folder, input.fileName, input.content, input.mimeType);
  }

  async delete(storagePath: string) {
    const absolutePath = buildAbsolutePath(storagePath);
    await rm(absolutePath, { force: true });
  }
}

export const localStorageProvider = new LocalStorageProvider();

export interface SaveBufferInput {
  folder: string;
  fileName: string;
  buffer: Buffer;
  mimeType: string;
}

export interface SaveTextInput {
  folder: string;
  fileName: string;
  content: string;
  mimeType: string;
}

export interface StoredFileResult {
  storagePath: string;
  publicUrl: string;
  mimeType: string;
  size: number;
}

export interface StorageProvider {
  saveBuffer(input: SaveBufferInput): Promise<StoredFileResult>;
  saveText(input: SaveTextInput): Promise<StoredFileResult>;
  delete(storagePath: string): Promise<void>;
}

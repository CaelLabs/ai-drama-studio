import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";

import { MOCK_EXPORT_NOTICE } from "@/lib/constants";
import { storageProvider } from "@/lib/storage";

const execFileAsync = promisify(execFile);

export interface FfmpegConcatInput {
  projectId: string;
  sourcePublicUrls: string[];
  outputFileName: string;
}

export interface FfmpegConcatResult {
  mode: "ffmpeg" | "mock";
  storagePath: string;
  publicUrl: string;
  mimeType: string;
  log: string[];
}

function toAbsolutePublicPath(publicUrl: string) {
  return path.join(process.cwd(), "public", publicUrl.replace(/^\//, ""));
}

function isRealVideoAsset(publicUrl: string) {
  return /\.(mp4|mov|mkv|webm)$/i.test(publicUrl);
}

export class FfmpegService {
  async isAvailable() {
    try {
      await execFileAsync("ffmpeg", ["-version"]);
      return true;
    } catch {
      return false;
    }
  }

  async concat(input: FfmpegConcatInput): Promise<FfmpegConcatResult> {
    const ffmpegAvailable = await this.isAvailable();

    if (!ffmpegAvailable || !input.sourcePublicUrls.every(isRealVideoAsset)) {
      const stored = await storageProvider.saveText({
        folder: `outputs/${input.projectId}`,
        fileName: input.outputFileName.replace(/\.(mp4|mov|mkv|webm)$/i, ".json"),
        content: JSON.stringify(
          {
            mode: "mock-export",
            createdAt: new Date().toISOString(),
            sourcePublicUrls: input.sourcePublicUrls,
            notice: MOCK_EXPORT_NOTICE,
          },
          null,
          2,
        ),
        mimeType: "application/json",
      });

      return {
        mode: "mock",
        storagePath: stored.storagePath,
        publicUrl: stored.publicUrl,
        mimeType: stored.mimeType,
        log: [MOCK_EXPORT_NOTICE],
      };
    }

    const outputPath = path.join(
      process.cwd(),
      "public",
      "outputs",
      input.projectId,
      input.outputFileName,
    );

    const concatList = input.sourcePublicUrls
      .map((publicUrl) => `file '${toAbsolutePublicPath(publicUrl).replace(/'/g, "'\\''")}'`)
      .join("\n");

    const listFile = await storageProvider.saveText({
      folder: `outputs/${input.projectId}`,
      fileName: `concat-${Date.now()}.txt`,
      content: concatList,
      mimeType: "text/plain",
    });

    await execFileAsync("ffmpeg", [
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      toAbsolutePublicPath(listFile.publicUrl),
      "-c",
      "copy",
      outputPath,
    ]);

    return {
      mode: "ffmpeg",
      storagePath: `outputs/${input.projectId}/${input.outputFileName}`,
      publicUrl: `/outputs/${input.projectId}/${input.outputFileName}`,
      mimeType: "video/mp4",
      log: ["ffmpeg export completed successfully."],
    };
  }
}

export const ffmpegService = new FfmpegService();

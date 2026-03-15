import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/lib/db";
import { getProjectPageData } from "@/lib/repositories/project-repository";
import { storageProvider } from "@/lib/storage";
import { slugify } from "@/lib/utils";

export const runtime = "nodejs";

const characterSchema = z.object({
  name: z.string().min(1),
  bio: z.string().optional(),
  profileSummary: z.string().optional(),
  visualDescription: z.string().optional(),
});

function getFileExtension(file: File) {
  const parts = file.name.split(".");
  if (parts.length > 1) {
    return parts.at(-1) ?? "bin";
  }

  if (file.type === "image/png") {
    return "png";
  }
  if (file.type === "image/jpeg") {
    return "jpg";
  }
  if (file.type === "image/webp") {
    return "webp";
  }

  return "bin";
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;

  try {
    const project = await db.project.findUnique({
      where: { id: projectId },
      select: { id: true },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    const formData = await request.formData();
    const input = characterSchema.parse({
      name: formData.get("name"),
      bio: formData.get("bio") || undefined,
      profileSummary: formData.get("profileSummary") || undefined,
      visualDescription: formData.get("visualDescription") || undefined,
    });

    const character = await db.character.create({
      data: {
        projectId,
        name: input.name,
        bio: input.bio?.trim() || null,
        profileSummary: input.profileSummary?.trim() || null,
        visualDescription: input.visualDescription?.trim() || null,
      },
    });

    const file = formData.get("referenceImage");

    if (file instanceof File && file.size > 0) {
      const extension = getFileExtension(file);
      const stored = await storageProvider.saveBuffer({
        folder: `uploads/${projectId}/characters`,
        fileName: `${Date.now()}-${slugify(input.name) || "character"}.${extension}`,
        buffer: Buffer.from(await file.arrayBuffer()),
        mimeType: file.type || "application/octet-stream",
      });

      await db.referenceImage.create({
        data: {
          characterId: character.id,
          label: file.name || `${input.name} reference`,
          storagePath: stored.storagePath,
          publicUrl: stored.publicUrl,
          mimeType: stored.mimeType,
          fileSize: stored.size,
        },
      });
    }

    const result = await getProjectPageData(projectId);
    return NextResponse.json({
      project: result,
      warning:
        !(file instanceof File && file.size > 0)
          ? "No reference image was uploaded. Character consistency may be weaker."
          : null,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to create character.",
      },
      { status: 400 },
    );
  }
}

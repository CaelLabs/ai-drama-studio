import { NextResponse } from "next/server";
import { z } from "zod";

import {
  getProjectPageData,
  updateProject,
} from "@/lib/repositories/project-repository";

const updateProjectSchema = z
  .object({
    title: z.string().min(2).optional(),
    logline: z.string().nullable().optional(),
    storyText: z.string().nullable().optional(),
  })
  .refine(
    (value) =>
      value.title !== undefined ||
      value.logline !== undefined ||
      value.storyText !== undefined,
    {
      message: "At least one project field is required.",
    },
  );

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;
  const project = await getProjectPageData(projectId);

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  return NextResponse.json({ project });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;

  try {
    const body = await request.json();
    const input = updateProjectSchema.parse(body);
    const project = await updateProject(projectId, input);

    return NextResponse.json({
      project,
      message: "Project draft saved.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to update project.",
      },
      { status: 400 },
    );
  }
}

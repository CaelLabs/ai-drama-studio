import { NextResponse } from "next/server";
import { z } from "zod";

import { parseProjectScript } from "@/lib/tasks/generation-service";
import { getProjectPageData } from "@/lib/repositories/project-repository";

const parseSchema = z.object({
  story: z.string().trim().min(1, "Story text is required before parsing."),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;

  try {
    const body = await request.json();
    const input = parseSchema.parse(body);

    const result = await parseProjectScript(projectId, input.story);
    const project = await getProjectPageData(projectId);

    return NextResponse.json({
      project,
      parse: result,
      warnings: result.warnings,
      message: `Parsed ${result.sceneCount} scenes and ${result.shotCount} shots.`,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to parse project.",
      },
      { status: 400 },
    );
  }
}

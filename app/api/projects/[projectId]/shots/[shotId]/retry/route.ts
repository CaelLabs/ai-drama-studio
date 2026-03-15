import { NextResponse } from "next/server";

import { getProjectShotsData } from "@/lib/repositories/project-repository";
import { retryShotGeneration } from "@/lib/tasks/generation-service";

export async function POST(
  _request: Request,
  {
    params,
  }: { params: Promise<{ projectId: string; shotId: string }> },
) {
  const { projectId, shotId } = await params;

  try {
    const retry = await retryShotGeneration(projectId, shotId);
    const project = await getProjectShotsData(projectId);

    return NextResponse.json({ project, retry });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to retry shot.",
      },
      { status: 400 },
    );
  }
}

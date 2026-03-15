import { NextResponse } from "next/server";

import {
  getProjectShotsData,
  getShotRecord,
} from "@/lib/repositories/project-repository";
import { retryShotGeneration } from "@/lib/tasks/generation-service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ shotId: string }> },
) {
  const { shotId } = await params;

  try {
    const shot = await getShotRecord(shotId);

    if (!shot) {
      return NextResponse.json({ error: "Shot not found." }, { status: 404 });
    }

    const retry = await retryShotGeneration(shot.projectId, shotId);
    const project = await getProjectShotsData(shot.projectId);

    return NextResponse.json({
      project,
      retry,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to retry shot.",
      },
      { status: 400 },
    );
  }
}

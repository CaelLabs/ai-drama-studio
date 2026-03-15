import { NextResponse } from "next/server";

import { pollProjectGeneration } from "@/lib/tasks/polling-service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;

  try {
    const project = await pollProjectGeneration(projectId);
    return NextResponse.json({ project });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to poll tasks.",
      },
      { status: 400 },
    );
  }
}

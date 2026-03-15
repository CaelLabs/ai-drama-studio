import { NextResponse } from "next/server";

import { exportProjectTimeline } from "@/lib/export/export-service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const { projectId } = await params;

  try {
    const project = await exportProjectTimeline(projectId);
    return NextResponse.json({ project });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to export project.",
      },
      { status: 400 },
    );
  }
}

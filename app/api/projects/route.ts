import { NextResponse } from "next/server";
import { z } from "zod";

import { createProject, listProjects } from "@/lib/repositories/project-repository";

const createProjectSchema = z.object({
  title: z.string().min(2),
  logline: z.string().optional(),
});

export async function GET() {
  const projects = await listProjects();
  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = createProjectSchema.parse(body);

    const project = await createProject(input);
    return NextResponse.json({ project });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Failed to create project.",
      },
      { status: 400 },
    );
  }
}

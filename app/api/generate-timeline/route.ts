import { NextResponse } from "next/server";
import { callAiJson } from "@/lib/ai-client";
import { logGeneratedTimeline } from "@/lib/ai-logging";
import { buildGenerateTimelinePrompt } from "@/lib/prompts";
import { buildMockTimeline } from "@/lib/timeline";
import { normalizeTimelineResponse } from "@/app/api/_shared/normalize";
import type { TeamMember } from "@/lib/team-members";

function normalizeSelectedMember(value: unknown): TeamMember | null {
  const record =
    typeof value === "object" && value ? (value as Record<string, unknown>) : null;
  if (!record) {
    return null;
  }

  const id = Number(record.id);
  const name = typeof record.name === "string" ? record.name.trim() : "";
  const email = typeof record.email === "string" ? record.email.trim() : "";

  if (!Number.isFinite(id) || !name || !email) {
    return null;
  }

  return { id, name, email };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const assignment =
      typeof body.assignmentText === "string"
        ? body.assignmentText.trim()
        : typeof body.assignment === "string"
          ? body.assignment.trim()
          : "";
    const projectDueDate =
      typeof body.projectDueDate === "string" && body.projectDueDate.trim()
        ? body.projectDueDate.trim()
        : typeof body.due_date === "string" && body.due_date.trim()
          ? body.due_date.trim()
          : null;
    const selectedMembers: TeamMember[] = Array.isArray(body.selectedMembers)
      ? body.selectedMembers
          .map(normalizeSelectedMember)
          .filter((member: TeamMember | null): member is TeamMember => member !== null)
      : [];

    if (!assignment) {
      return NextResponse.json(
        { error: "Please enter an assignment before generating a timeline." },
        { status: 400 },
      );
    }

    if (selectedMembers.length === 0) {
      return NextResponse.json(
        { error: "Please add at least one team member before generating a timeline." },
        { status: 400 },
      );
    }

    const aiMode = process.env.AI_MODE || "mock";

    const timeline =
      aiMode !== "mock"
        ? normalizeTimelineResponse(
            await callAiJson(
              buildGenerateTimelinePrompt(assignment, selectedMembers, projectDueDate),
            ),
          )
        : buildMockTimeline(assignment, projectDueDate, selectedMembers);

    logGeneratedTimeline({
      mode: aiMode,
      assignment: projectDueDate
        ? `${assignment} [project_due_date=${projectDueDate}] [members=${selectedMembers
            .map((member) => member.name)
            .join(", ")}]`
        : `${assignment} [members=${selectedMembers
            .map((member) => member.name)
            .join(", ")}]`,
      timeline,
    });

    return NextResponse.json(timeline);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Something went wrong while generating the timeline.";

    console.error("\n[AI][generate-timeline][error]", message);

    return NextResponse.json(
      { error: message },
      { status: 500 },
    );
  }
}

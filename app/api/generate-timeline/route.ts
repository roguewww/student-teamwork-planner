import { NextResponse } from "next/server";
import { callAiJson } from "@/lib/ai-client";
import { logGeneratedTimeline } from "@/lib/ai-logging";
import { buildGenerateTimelinePrompt } from "@/lib/prompts";
import { buildMockTimeline, TEAM_MEMBERS } from "@/lib/timeline";
import { normalizeTimelineResponse } from "@/app/api/_shared/normalize";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const assignment =
      typeof body.assignment === "string" ? body.assignment.trim() : "";
    const teamSize =
      typeof body.teamSize === "number" && body.teamSize > 0
        ? body.teamSize
        : TEAM_MEMBERS.length;

    if (!assignment) {
      return NextResponse.json(
        { error: "Please enter an assignment before generating a timeline." },
        { status: 400 },
      );
    }

    const aiMode = process.env.AI_MODE || "mock";

    const timeline =
      aiMode !== "mock"
        ? normalizeTimelineResponse(
            await callAiJson(buildGenerateTimelinePrompt(assignment, teamSize)),
          )
        : buildMockTimeline(assignment);

    logGeneratedTimeline({
      mode: aiMode,
      assignment,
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

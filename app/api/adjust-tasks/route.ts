import { NextResponse } from "next/server";
import { callAiJson } from "@/lib/ai-client";
import { logAdjustSuggestion } from "@/lib/ai-logging";
import { normalizeAdjustSuggestionResponse } from "@/app/api/_shared/normalize";
import { buildAdjustSuggestionPrompt } from "@/lib/prompts";
import {
  buildAdjustSuggestion,
  TEAM_MEMBERS,
  type TimelineResponse,
} from "@/lib/timeline";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const feedback =
      typeof body.feedback === "string" ? body.feedback.trim() : "";
    const selectedAssignee =
      typeof body.selectedAssignee === "string"
        ? body.selectedAssignee.trim()
        : "";
    const selectedTaskLabel =
      typeof body.selectedTaskLabel === "string"
        ? body.selectedTaskLabel.trim()
        : "";
    const selectedStepIndex =
      typeof body.selectedStepIndex === "number" ? body.selectedStepIndex : -1;
    const teamSize =
      typeof body.teamSize === "number" && body.teamSize > 0
        ? body.teamSize
        : TEAM_MEMBERS.length;
    const timeline = body.timeline as TimelineResponse | undefined;

    if (!feedback) {
      return NextResponse.json(
        { error: "Please describe what you want to change first." },
        { status: 400 },
      );
    }

    if (!timeline || !Array.isArray(timeline.steps)) {
      return NextResponse.json(
        { error: "We could not find the current timeline to adjust." },
        { status: 400 },
      );
    }

    if (selectedStepIndex < 0 || selectedStepIndex >= timeline.steps.length) {
      return NextResponse.json(
        { error: "Please choose one of your assigned tasks first." },
        { status: 400 },
      );
    }

    if (!selectedTaskLabel || !selectedAssignee) {
      return NextResponse.json(
        { error: "Please choose one of your assigned tasks first." },
        { status: 400 },
      );
    }

    const aiMode = process.env.AI_MODE || "mock";

    const suggestion =
      aiMode !== "mock"
        ? normalizeAdjustSuggestionResponse(
            await callAiJson(
              buildAdjustSuggestionPrompt({
                feedback,
                selectedAssignee,
                selectedTaskLabel,
                selectedStepIndex,
                timeline,
                teamSize,
              }),
            ),
          )
        : buildAdjustSuggestion(
            timeline,
            feedback,
            selectedStepIndex,
            selectedAssignee,
            selectedTaskLabel,
          );

    logAdjustSuggestion({
      mode: aiMode,
      feedback,
      selectedTaskLabel,
      suggestion,
    });

    return NextResponse.json(suggestion);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Something went wrong while adjusting the tasks.";

    console.error("\n[AI][adjust-tasks][error]", message);

    return NextResponse.json(
      { error: message },
      { status: 500 },
    );
  }
}

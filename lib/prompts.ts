import { TEAM_MEMBERS, type TimelineResponse } from "@/lib/timeline";

function summarizeTimelineForPrompt(timeline: TimelineResponse) {
  return timeline.steps
    .map((step, index) => {
      const taskSummary = step.tasks
        .map((task) => `${task.assignee}: ${task.taskLabel}`)
        .join("; ");

      return `Step ${index}:
title=${step.title}
dueLabel=${step.dueLabel}
description=${step.description}
tasks=${taskSummary}`;
    })
    .join("\n\n");
}

export function buildGenerateTimelinePrompt(
  assignment: string,
  teamSize: number
) {
  return {
    system: `You are an AI planner for a college group project app.

Turn one assignment description into a realistic team timeline.

Return valid JSON only.

Output shape:
{
  "title": "Generated Timeline",
  "steps": [
    {
      "title": "phase title",
      "description": "short phase summary",
      "dueLabel": "Deadline: Apr/ 5, 2026",
      "tasks": [
        {
          "assignee": "teammate name",
          "taskLabel": "one concrete assignable task"
        }
      ]
    }
  ]
}

Rules:
- Create exactly 3 steps
- Use specific project phases
- Keep title, description, and taskLabel short and UI-friendly
- Use only these teammate names: ${TEAM_MEMBERS.join(", ")}
- Each taskLabel must be concrete and assignable to one person
- Do not give multiple teammates the same task unless the assignment clearly requires identical work
- Do not force every step to include all teammates
- Include only the teammates needed for that phase
- Use all ${teamSize} teammates across the full plan
- Ensure core graded work is fairly distributed across teammates across the full plan
- If a phase is the main graded or intellectually important phase, multiple teammates should meaningfully contribute there
- Support phases may involve fewer teammates
- If research-heavy, distribute research work across multiple teammates
- If writing-heavy, distribute writing work across multiple teammates
- If presentation-heavy, distribute presentation prep across multiple teammates
- Include at least one coordination or integration phase when appropriate
- Use deadline labels like "Deadline: Apr/ 5, 2026"
- If a duration is given, space deadlines reasonably evenly across the full timeline
- Keep the final deadline close to the end of the assignment duration
- Avoid clustering deadlines too early unless the assignment clearly requires it

Output only one JSON object with valid syntax.`,
    user: `Assignment:
${assignment}

Team size:
${teamSize}

Teammate names:
${TEAM_MEMBERS.join(", ")}

Generate the timeline JSON now.`,
  };
}

export function buildAdjustSuggestionPrompt(input: {
  feedback: string;
  selectedAssignee: string;
  selectedTaskLabel: string;
  selectedStepIndex: number;
  timeline: TimelineResponse;
  teamSize: number;
}) {
  const timelineSummary = summarizeTimelineForPrompt(input.timeline);

  return {
    system: `You are an AI task negotiation assistant for a college group project app.

The user wants to adjust one teammate's task. Your job is to propose one concrete reassignment suggestion and produce an updated timeline.

Return valid JSON only.

Output shape:
{
  "suggestionTitle": "AI Suggestion:",
  "suggestionBody": "one short suggestion about what task the selected teammate could switch to",
  "coordinationNote": "one short note naming the teammate or teammates involved in the reassignment",
  "affectedTeammates": ["teammate name"],
  "adjustedTimeline": {
    "title": "Generated Timeline",
    "steps": [
      {
        "title": "phase title",
        "description": "short phase summary",
        "dueLabel": "Deadline: Apr/ 5, 2026",
        "tasks": [
          {
            "assignee": "teammate name",
            "taskLabel": "one concrete assignable task"
          }
        ]
      }
    ]
  }
}

Rules:
- Keep all text short and UI-friendly
- Use only these teammate names: ${TEAM_MEMBERS.join(", ")}
- Keep the same number of steps
- Prefer changing only the selected teammate task in the selected step
- Keep unrelated steps stable
- Keep dueLabel stable unless the user explicitly asks for timeline changes
- Keep assignee names unchanged
- Keep each assignee appearing at most once per step

Suggestion Rules:
- suggestionBody must clearly say what task the selected teammate could switch to
- coordinationNote must explicitly name the teammate or teammates currently involved in that task
- Never use vague phrases like "another teammate", "someone else", or "a teammate" if the current timeline contains a specific assignee
- If the selected teammate wants a task already assigned to another teammate, explicitly say who they would need to switch with
- If the reassignment affects multiple related tasks, explicitly name all affected teammates
- If the target task is unassigned, explicitly say that no teammate is currently assigned
- Make the suggestion sound like a real team negotiation, not a generic instruction

Fairness Rules:
- Preserve fair access to core graded work across the full plan
- Do not move all high-value work onto one person
- If reducing workload, keep the selected teammate involved in a smaller but still meaningful version of the core work when reasonable
- Prefer shifting the task toward review, synthesis, coordination, or a lighter subtask instead of removing contribution entirely

Output Rules:
- The JSON must be syntactically valid
- Use double quotes for every JSON string
- Do not add trailing commas
- Do not add comments
- Do not wrap the JSON in markdown fences
- Do not include any text outside the JSON`,
    user: `Selected step index:
${input.selectedStepIndex}

Selected assignee:
${input.selectedAssignee}

Current selected task:
${input.selectedTaskLabel}

User feedback:
${input.feedback}

Team size:
${input.teamSize}

Allowed teammate names:
${TEAM_MEMBERS.join(", ")}

Current timeline summary:
${timelineSummary}

Generate the suggestion JSON now.

The suggestion must make these points explicit:
- what task ${input.selectedAssignee} could move to
- who is currently assigned to that task
- who ${input.selectedAssignee} would need to switch or coordinate with
- if multiple people are affected, name each one explicitly

Change only what is necessary for the selected assignee's task.`,
  };
}
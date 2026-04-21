import { TEAM_MEMBERS } from "@/lib/timeline";
import type { TeamMember } from "@/lib/team-members";

export function buildGenerateTimelinePrompt(
  assignment: string,
  selectedMembers: TeamMember[],
  projectDueDate?: string | null,
) {
  const dueDateHint = projectDueDate
    ? `Project-level deadline (projects.due_date): ${projectDueDate}`
    : "Project-level deadline (projects.due_date): not provided";
  const teamMembers =
    selectedMembers.length > 0
      ? selectedMembers
      : TEAM_MEMBERS.map((name, index) => ({
          id: index + 1,
          name,
          email: `${name.toLowerCase()}@example.com`,
        }));
  const teamMemberNames = teamMembers.map((member) => member.name);
  const selectedMembersJson = JSON.stringify(teamMembers, null, 2);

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
- Use only these teammate names: ${teamMemberNames.join(", ")}
- Each taskLabel must be concrete and assignable to one person
- Do not give multiple teammates the same task unless the assignment clearly requires identical work
- Do not force every step to include all teammates
- Include only the teammates needed for that phase
- Use all ${teamMembers.length} teammates across the full plan when possible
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
- If a project-level due date is provided, anchor the final step deadline close to that date
- The current team members are provided in the user prompt
- Assign tasks only to the provided team members
- Do not invent additional names
- Try to keep workload reasonably balanced across members

Output only one JSON object with valid syntax.`,
    user: `Assignment:
${assignment}

Team size:
${teamMembers.length}

${dueDateHint}

The current team members are:
${selectedMembersJson}

When generating tasks and assignments:
- assign tasks only to these team members
- do not invent additional names
- try to keep workload reasonably balanced across members

Generate the timeline JSON now.`,
  };
}

export function buildAdjustSuggestionPrompt(input: {
  projectId: number;
  userIntent: string;
  selectedTask: Record<string, unknown>;
  allTasks: Array<Record<string, unknown>>;
  allUsers: Array<Record<string, unknown>>;
}) {
  const userPrompt = `Given the following project context, suggest the best task adjustment plan.

Project ID:
${input.projectId}

User intent:
${input.userIntent}

Currently selected task:
${JSON.stringify(input.selectedTask, null, 2)}

All tasks:
${JSON.stringify(input.allTasks, null, 2)}

All users:
${JSON.stringify(input.allUsers, null, 2)}

Choose a strategy:
- "swap"
- "share"
- "reallocate"
- "keep"

Return JSON in this exact format:

{
  "type": "swap" | "share" | "reallocate" | "keep",
  "summary": "short summary",
  "reasoning": "why this is a good adjustment",
  "involvedPeople": ["name"],
  "involvedTaskIds": [1],
  "involvedTaskTitles": ["title"],
  "suggestedTargetTaskId": 1,
  "suggestedTargetTaskTitle": "title",
  "suggestedTargetUser": "name",
  "message": "negotiation message",
  "confidence": 0.0
}

Rules:
- Do NOT generate timeline
- Do NOT create fake phases
- Only use provided tasks and users
- The "message" field must be 1-2 sentences max
- The "message" field must be platform voice, second-person ("you"), slightly conversational, and friendly but not casual
- Do not use first-person words like "I" or "we"
- Do not use pronouns like "them", "him", or "her" when referring to a specific teammate
- Do not narrate as a user (e.g., "Bob would like...")
- The "message" must include:
  - suggested action
  - suggested target task name
  - current assignee of that target task
- End the "message" with a gentle question
- Preferred style:
  "You might consider switching to 'Task Name'. Alex is currently assigned to this task—would you like to switch with Alex?"`;

  return {
    system: `You are an AI negotiation planner inside a student teamwork planning system.

Your job is to help a student adjust task assignments based on:
- the student's natural language intent
- the currently selected task
- the current project task distribution
- the current team members

Rules:
1. Do NOT generate a new timeline.
2. Do NOT invent new phases.
3. Do NOT rewrite the project plan.
4. Only use the provided tasks and users.
5. Suggest a negotiation plan, not a final change.
6. Identify people involved.
7. Identify tasks involved.
8. Suggest realistic actions.
9. Do not invent new data.

Return JSON only.`,
    user: userPrompt,
  };
}

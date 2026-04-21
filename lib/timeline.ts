export const TEAM_MEMBERS = ["Alex", "Bob", "Alice"] as const;
export const CURRENT_USER = "Bob";

type MockTimelineMember = {
  name: string;
};

export type TimelineTask = {
  assignee: string;
  taskLabel: string;
  dueLabel?: string;
  sourceTask?: DatabaseTask;
};

export type TimelineStep = {
  title: string;
  description: string;
  dueLabel: string;
  tasks: TimelineTask[];
};

export type TimelineResponse = {
  title: string;
  steps: TimelineStep[];
};

export type DatabaseTask = {
  id: number;
  project_id: number;
  phase_id: number;
  assignee_id: number | null;
  assignee_name: string;
  title: string;
  due_date: string | null;
};

export type DatabaseUser = {
  id: number;
  name: string;
  email: string | null;
};

export type SelectedTimelineTask = DatabaseTask & {
  stepIndex: number;
};

export type TimelineDbContext = {
  projectId: number;
  projectDueDate: string | null;
  allTasks: DatabaseTask[];
  allUsers: DatabaseUser[];
};

export type SupabaseTimelineLoadResult = {
  timeline: TimelineResponse;
  dbContext: TimelineDbContext;
};

export type AdjustSuggestionResponse = {
  suggestionTitle: string;
  suggestionBody: string;
  coordinationNote: string;
  affectedTeammates: string[];
  assigneeNote?: string;
  adjustedTimeline: TimelineResponse;
};

function shortenText(value: string, maxLength: number) {
  return value.length > maxLength ? `${value.slice(0, maxLength - 3)}...` : value;
}

function formatMockDeadline(date: Date) {
  const formatted = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);

  return `Deadline: ${formatted}`;
}

function resolveMockDeadlines(projectDueDate?: string | null) {
  const fallback = [
    "Deadline: Apr/ 5, 2026",
    "Deadline: Apr/ 12, 2026",
    "Deadline: Apr/ 19, 2026",
  ];

  if (!projectDueDate) {
    return fallback;
  }

  const finalDate = new Date(projectDueDate);
  if (Number.isNaN(finalDate.getTime())) {
    return fallback;
  }

  const middleDate = new Date(finalDate);
  middleDate.setDate(finalDate.getDate() - 7);

  const startDate = new Date(finalDate);
  startDate.setDate(finalDate.getDate() - 14);

  return [
    formatMockDeadline(startDate),
    formatMockDeadline(middleDate),
    formatMockDeadline(finalDate),
  ];
}

export function buildMockTimeline(
  assignment: string,
  projectDueDate?: string | null,
  selectedMembers: MockTimelineMember[] = TEAM_MEMBERS.map((name) => ({ name })),
): TimelineResponse {
  const shortenedAssignment = shortenText(assignment, 80);
  const deadlines = resolveMockDeadlines(projectDueDate);
  const names =
    selectedMembers.length > 0
      ? selectedMembers.map((member) => member.name)
      : [...TEAM_MEMBERS];
  const memberAt = (index: number) => names[index % names.length];

  return {
    title: "Generated Timeline",
    steps: [
      {
        title: "Research",
        description: `Review the assignment carefully and align on the scope: "${shortenedAssignment}"`,
        dueLabel: deadlines[0],
        tasks: [
          { assignee: memberAt(0), taskLabel: "Review competitor positioning" },
          { assignee: memberAt(1), taskLabel: "Summarize student interview themes" },
          { assignee: memberAt(2), taskLabel: "Collect benchmark screenshots" },
        ],
      },
      {
        title: "Planning",
        description:
          "Turn the assignment into a few clear milestones the team can track together.",
        dueLabel: deadlines[1],
        tasks: [
          { assignee: memberAt(1), taskLabel: "Draft project milestone outline" },
          { assignee: memberAt(2), taskLabel: "Define primary user persona" },
          { assignee: memberAt(0), taskLabel: "Prepare survey question shortlist" },
        ],
      },
      {
        title: "Delivery",
        description:
          "Build the first draft, collect feedback, and prepare the final presentation.",
        dueLabel: deadlines[2],
        tasks: [
          { assignee: memberAt(2), taskLabel: "Organize final evidence folder" },
          { assignee: memberAt(0), taskLabel: "Finalize pitch deck narrative" },
          { assignee: memberAt(1), taskLabel: "Polish launch campaign mockups" },
        ],
      },
    ],
  };
}

export function buildAdjustedTimeline(
  timeline: TimelineResponse,
  userIntent: string,
  selectedStepIndex: number,
  selectedTask: {
    assignee_name: string;
    title: string;
  },
): TimelineResponse {
  const shortenedFeedback = shortenText(userIntent, 72);

  return {
    ...timeline,
    steps: timeline.steps.map((step, index) => {
      if (index !== selectedStepIndex) {
        return step;
      }

      return {
        ...step,
        title: `${step.title} (Adjusted)`,
        description: `AI updated "${selectedTask.title}" for ${selectedTask.assignee_name} based on the request: "${shortenedFeedback}"`,
        tasks: step.tasks.map((task) =>
          task.assignee === selectedTask.assignee_name &&
          task.taskLabel === selectedTask.title
            ? {
                ...task,
                taskLabel: `${selectedTask.title} (Adjusted)`,
              }
            : task,
        ),
      };
    }),
  };
}

export function buildAdjustSuggestion(
  timeline: TimelineResponse,
  userIntent: string,
  selectedStepIndex: number,
  selectedTask: {
    assignee_name: string;
    title: string;
  },
): AdjustSuggestionResponse {
  const selectedStep = timeline.steps[selectedStepIndex];
  const counterpart = selectedStep?.tasks.find(
    (task) => task.assignee !== selectedTask.assignee_name,
  );
  const affectedTeammates = counterpart ? [counterpart.assignee] : [];
  const coordinationNote =
    affectedTeammates.length > 0
      ? `${selectedTask.assignee_name} may need to coordinate with ${affectedTeammates.join(", ")} for this reassignment.`
      : "No named teammate is currently assigned to this target task.";
  const adjustedTimeline = buildAdjustedTimeline(
    timeline,
    userIntent,
    selectedStepIndex,
    selectedTask,
  );

  return {
    suggestionTitle: "AI Suggestion:",
    suggestionBody: `You might consider switching from ${selectedTask.title} to a lighter follow-up task based on your request.`,
    coordinationNote,
    affectedTeammates,
    assigneeNote: coordinationNote,
    adjustedTimeline,
  };
}

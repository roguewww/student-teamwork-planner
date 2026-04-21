import type {
  DatabaseTask,
  DatabaseUser,
  SupabaseTimelineLoadResult,
  TimelineTask,
} from "@/lib/timeline";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type ProjectRow = {
  id: number | string;
  title: string | null;
  due_date: string | null;
};

type PhaseRow = {
  id: number | string;
  project_id: number | string;
  title: string | null;
  due_date: string | null;
  phase_order: number | null;
};

type TaskRow = {
  id: number | string;
  project_id: number | string;
  phase_id: number | string | null;
  assignee_id: number | string | null;
  title: string | null;
  due_date: string | null;
  sort_order: number | null;
  created_at: string | null;
};

type UserRow = {
  id: number | string;
  name: string | null;
  email: string | null;
};

const PROJECT_TITLE_FALLBACK = "Generated Timeline";
const PHASE_DESCRIPTION_FALLBACK = "No description provided.";

function toNumericId(value: number | string, label: string) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    throw new Error(`Invalid ${label}: ${value}`);
  }

  return numeric;
}

function toDateInputValue(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  const isoDateMatch = value.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoDateMatch) {
    return isoDateMatch[1];
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed.toISOString().slice(0, 10);
}

function toTimestamp(value: string | null | undefined) {
  if (!value) {
    return Number.POSITIVE_INFINITY;
  }

  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? Number.POSITIVE_INFINITY : timestamp;
}

function compareNullableNumbers(a: number | null, b: number | null) {
  const aValue = a ?? Number.POSITIVE_INFINITY;
  const bValue = b ?? Number.POSITIVE_INFINITY;
  return aValue - bValue;
}

function compareIds(a: number | string, b: number | string) {
  return String(a).localeCompare(String(b));
}

function sortPhases(a: PhaseRow, b: PhaseRow) {
  const byOrder = compareNullableNumbers(a.phase_order, b.phase_order);
  if (byOrder !== 0) {
    return byOrder;
  }

  const byDueDate = toTimestamp(a.due_date) - toTimestamp(b.due_date);
  if (byDueDate !== 0) {
    return byDueDate;
  }

  return compareIds(a.id, b.id);
}

function sortTasks(a: TaskRow, b: TaskRow) {
  const bySortOrder = compareNullableNumbers(a.sort_order, b.sort_order);
  if (bySortOrder !== 0) {
    return bySortOrder;
  }

  const byCreatedAt = toTimestamp(a.created_at) - toTimestamp(b.created_at);
  if (byCreatedAt !== 0) {
    return byCreatedAt;
  }

  return compareIds(a.id, b.id);
}

function formatDateLabel(
  value: string | null | undefined,
  prefix: "Deadline" | "Due",
) {
  if (!value) {
    return undefined;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }

  const formatted = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(date);

  return `${prefix}: ${formatted}`;
}

function mapAssigneeName(
  task: TaskRow,
  usersById: Map<string, UserRow>,
): string {
  if (task.assignee_id === null || task.assignee_id === undefined) {
    return "Unassigned";
  }

  const assigneeId = String(task.assignee_id);
  const user = usersById.get(assigneeId);

  if (!user) {
    return `User #${assigneeId}`;
  }

  if (user.name && user.name.trim()) {
    return user.name.trim();
  }

  if (user.email && user.email.trim()) {
    return user.email.trim();
  }

  return `User #${assigneeId}`;
}

export async function fetchProjectTimelineFromSupabase(
  projectId: number | string,
): Promise<SupabaseTimelineLoadResult> {
  const supabase = getSupabaseBrowserClient();

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id,title,due_date")
    .eq("id", projectId)
    .maybeSingle<ProjectRow>();

  if (projectError) {
    throw new Error(`Failed to load project: ${projectError.message}`);
  }

  if (!project) {
    throw new Error(`Project with id=${projectId} not found.`);
  }

  const resolvedProjectId = toNumericId(project.id, "project id");

  const { data: phasesData, error: phasesError } = await supabase
    .from("phases")
    .select("id,project_id,title,due_date,phase_order")
    .eq("project_id", projectId)
    .order("phase_order", { ascending: true, nullsFirst: false });

  if (phasesError) {
    throw new Error(`Failed to load phases: ${phasesError.message}`);
  }

  const { data: tasksData, error: tasksError } = await supabase
    .from("tasks")
    .select("id,project_id,phase_id,assignee_id,title,due_date,sort_order,created_at")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true, nullsFirst: false });

  if (tasksError) {
    throw new Error(`Failed to load tasks: ${tasksError.message}`);
  }

  const phases = ((phasesData ?? []) as PhaseRow[]).slice().sort(sortPhases);
  const tasks = ((tasksData ?? []) as TaskRow[]).slice();

  const assigneeIds = Array.from(
    new Set(
      tasks
        .map((task) => task.assignee_id)
        .filter(
          (assigneeId): assigneeId is number | string =>
            assigneeId !== null && assigneeId !== undefined,
        ),
    ),
  );

  const usersById = new Map<string, UserRow>();

  if (assigneeIds.length > 0) {
    const { data: usersData, error: usersError } = await supabase
      .from("users")
      .select("id,name,email")
      .in("id", assigneeIds);

    if (usersError) {
      throw new Error(`Failed to load users: ${usersError.message}`);
    }

    for (const user of (usersData ?? []) as UserRow[]) {
      usersById.set(String(user.id), user);
    }
  }

  const tasksByPhaseId = new Map<string, TaskRow[]>();
  const allTasks: DatabaseTask[] = [];

  for (const task of tasks) {
    const numericTaskId = toNumericId(task.id, "task id");
    const numericPhaseId =
      task.phase_id === null || task.phase_id === undefined
        ? -1
        : toNumericId(task.phase_id, "phase id");
    const numericAssigneeId =
      task.assignee_id === null || task.assignee_id === undefined
        ? null
        : toNumericId(task.assignee_id, "assignee id");

    allTasks.push({
      id: numericTaskId,
      project_id: resolvedProjectId,
      phase_id: numericPhaseId,
      assignee_id: numericAssigneeId,
      assignee_name: mapAssigneeName(task, usersById),
      title: task.title?.trim() || "Untitled task",
      due_date: task.due_date ?? null,
    });

    if (task.phase_id === null || task.phase_id === undefined) {
      continue;
    }

    const phaseId = String(task.phase_id);
    const current = tasksByPhaseId.get(phaseId) ?? [];
    current.push(task);
    tasksByPhaseId.set(phaseId, current);
  }

  const steps = phases.map((phase, index) => {
    const phaseTasks = (tasksByPhaseId.get(String(phase.id)) ?? [])
      .slice()
      .sort(sortTasks)
      .map<TimelineTask>((task) => {
        const sourceTask: DatabaseTask = {
          id: toNumericId(task.id, "task id"),
          project_id: resolvedProjectId,
          phase_id: toNumericId(phase.id, "phase id"),
          assignee_id:
            task.assignee_id === null || task.assignee_id === undefined
              ? null
              : toNumericId(task.assignee_id, "assignee id"),
          assignee_name: mapAssigneeName(task, usersById),
          title: task.title?.trim() || "Untitled task",
          due_date: task.due_date ?? null,
        };

        return {
          assignee: sourceTask.assignee_name,
          taskLabel: sourceTask.title,
          dueLabel: formatDateLabel(sourceTask.due_date, "Due"),
          sourceTask,
        };
      });

    return {
      title: phase.title?.trim() || `Phase ${index + 1}`,
      description: PHASE_DESCRIPTION_FALLBACK,
      dueLabel: formatDateLabel(phase.due_date, "Deadline") || "Deadline: TBD",
      tasks: phaseTasks,
    };
  });

  const allUsers: DatabaseUser[] = Array.from(usersById.values()).map((user) => ({
    id: toNumericId(user.id, "user id"),
    name:
      (user.name && user.name.trim()) ||
      (user.email && user.email.trim()) ||
      `User #${user.id}`,
    email: user.email ?? null,
  }));

  return {
    timeline: {
      title: project.title?.trim() || PROJECT_TITLE_FALLBACK,
      steps,
    },
    dbContext: {
      projectId: resolvedProjectId,
      projectDueDate: toDateInputValue(project.due_date),
      allTasks,
      allUsers,
    },
  };
}

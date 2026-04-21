"use client";

import { useState } from "react";
import { AssignmentForm } from "@/components/assignment-form";
import { ProjectSidebar } from "@/components/project-sidebar";
import { RightActionNav } from "@/components/right-action-nav";
import { TimelinePreview } from "@/components/timeline-preview";
import { fetchProjectTimelineFromSupabase } from "@/lib/supabase/timeline-query";
import {
  DEFAULT_SELECTED_MEMBERS,
  type TeamMember,
} from "@/lib/team-members";
import type {
  AdjustSuggestionResponse,
  SelectedTimelineTask,
  TimelineDbContext,
  TimelineResponse,
} from "@/lib/timeline";

type AdjustApiSuggestion = {
  type: "swap" | "share" | "reallocate" | "keep";
  summary: string;
  reasoning: string;
  involvedPeople: string[];
  involvedTaskIds: number[];
  involvedTaskTitles: string[];
  suggestedTargetTaskId: number;
  suggestedTargetTaskTitle: string;
  suggestedTargetUser: string;
  message: string;
  confidence: number;
};

function toUiSuggestion(
  suggestion: AdjustApiSuggestion,
  currentTimeline: TimelineResponse,
): AdjustSuggestionResponse {
  const message =
    typeof suggestion.message === "string" && suggestion.message.trim()
      ? suggestion.message.trim()
      : "AI returned a negotiation suggestion.";

  return {
    suggestionTitle: "AI Suggestion:",
    suggestionBody: message,
    coordinationNote: "",
    affectedTeammates: Array.isArray(suggestion.involvedPeople)
      ? suggestion.involvedPeople
      : [],
    assigneeNote: undefined,
    adjustedTimeline: currentTimeline,
  };
}

export default function HomePage() {
  const [assignment, setAssignment] = useState(
    "Develop a marketing and launch plan for a new student-focused campus fitness app.",
  );
  const [projectDueDate, setProjectDueDate] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<TeamMember[]>(
    DEFAULT_SELECTED_MEMBERS,
  );
  const [planNeedsRefresh, setPlanNeedsRefresh] = useState(false);
  const [timeline, setTimeline] = useState<TimelineResponse | null>(null);
  const [timelineDbContext, setTimelineDbContext] =
    useState<TimelineDbContext | null>(null);
  const [isAdjustMode, setIsAdjustMode] = useState(false);
  const [selectedTask, setSelectedTask] =
    useState<SelectedTimelineTask | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoadingSupabase, setIsLoadingSupabase] = useState(false);
  const [isAdjusting, setIsAdjusting] = useState(false);
  const [error, setError] = useState("");
  const [supabaseError, setSupabaseError] = useState("");
  const [adjustError, setAdjustError] = useState("");
  const [pendingSuggestion, setPendingSuggestion] =
    useState<AdjustSuggestionResponse | null>(null);
  const [aiHistory, setAiHistory] = useState<
    Array<{ userMessage: string; aiSuggestion: string }>
  >([]);

  async function handleGenerateTimeline() {
    setIsGenerating(true);
    setError("");
    setSupabaseError("");

    try {
      const response = await fetch("/api/generate-timeline", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          assignment,
          assignmentText: assignment,
          due_date: projectDueDate || null,
          projectDueDate: projectDueDate || null,
          selectedMembers,
        }),
      });

      const data = (await response.json()) as
        | TimelineResponse
        | { error: string };

      if (!response.ok) {
        const message =
          "error" in data ? data.error : "Failed to generate a timeline.";
        setError(message);
        return;
      }

      if ("error" in data) {
        setError(data.error);
        return;
      }

      setTimeline(data);
      setTimelineDbContext(null);
      setPlanNeedsRefresh(false);
      setIsAdjustMode(false);
      setSelectedTask(null);
      setPendingSuggestion(null);
      setAiHistory([]);
    } catch {
      setError("Could not connect to the server. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleLoadSupabaseTimeline() {
    setIsLoadingSupabase(true);
    setSupabaseError("");

    try {
      const result = await fetchProjectTimelineFromSupabase(1);

      setTimeline(result.timeline);
      setTimelineDbContext(result.dbContext);
      setProjectDueDate(result.dbContext.projectDueDate ?? "");
      setPlanNeedsRefresh(false);
      setIsAdjustMode(false);
      setSelectedTask(null);
      setPendingSuggestion(null);
      setAiHistory([]);
    } catch (loadError) {
      const message =
        loadError instanceof Error
          ? loadError.message
          : "Could not load project timeline from Supabase.";
      setSupabaseError(message);
    } finally {
      setIsLoadingSupabase(false);
    }
  }

  async function handleAdjustTasks(userIntent: string) {
    if (!selectedTask) {
      setAdjustError("Please click one of your bold tasks first.");
      return;
    }

    setIsAdjusting(true);
    setAdjustError("");

    try {
      console.log("\n[Adjust][selected-task]", selectedTask);

      const adjustmentPayload = {
        userIntent,
        projectId: timelineDbContext?.projectId ?? selectedTask.project_id,
        selectedTask: {
          id: selectedTask.id,
          project_id: selectedTask.project_id,
          phase_id: selectedTask.phase_id,
          assignee_id: selectedTask.assignee_id,
          assignee_name: selectedTask.assignee_name,
          title: selectedTask.title,
          due_date: selectedTask.due_date,
        },
        allTasks: timelineDbContext?.allTasks ?? [],
        allUsers: timelineDbContext?.allUsers ?? [],
      };

      console.log("\n[Adjust][frontend-payload]", adjustmentPayload);

      const response = await fetch("/api/adjust-tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(adjustmentPayload),
      });

      const data = (await response.json()) as
        | AdjustApiSuggestion
        | { error: string };

      if (!response.ok) {
        const message =
          "error" in data ? data.error : "Failed to adjust the tasks.";
        setAdjustError(message);
        return;
      }

      if ("error" in data) {
        setAdjustError(data.error);
        return;
      }

      if (!timeline) {
        setAdjustError("Timeline context is missing. Please reload and try again.");
        return;
      }

      setPendingSuggestion(toUiSuggestion(data, timeline));
      setAiHistory((current) => [
        ...current,
        {
          userMessage: userIntent,
          aiSuggestion:
            typeof data.message === "string" && data.message.trim()
              ? data.message
              : "AI returned a negotiation suggestion.",
        },
      ]);
    } catch {
      setAdjustError("Could not connect to the server. Please try again.");
    } finally {
      setIsAdjusting(false);
    }
  }

  function handleCloseTimeline() {
    setTimeline(null);
    setTimelineDbContext(null);
    setPlanNeedsRefresh(false);
    setError("");
    setAdjustError("");
    setIsAdjustMode(false);
    setSelectedTask(null);
    setPendingSuggestion(null);
    setAiHistory([]);
  }

  function handleSelectedMembersChange(nextMembers: TeamMember[]) {
    setSelectedMembers(nextMembers);
    if (timeline) {
      setPlanNeedsRefresh(true);
    }
  }

  return (
    <main className="min-h-screen bg-white text-ink">
      <div className="mx-auto flex min-h-screen w-full max-w-[1200px] items-start justify-between gap-10 px-8 py-12 lg:px-10 lg:py-20">
        <ProjectSidebar />

        <div className="flex min-h-[680px] min-w-0 flex-1 flex-col justify-between gap-12">
          <AssignmentForm
            assignment={assignment}
            projectDueDate={projectDueDate}
            selectedMembers={selectedMembers}
            planNeedsRefresh={planNeedsRefresh}
            isLoading={isGenerating}
            isSupabaseLoading={isLoadingSupabase}
            error={error}
            supabaseError={supabaseError}
            onAssignmentChange={setAssignment}
            onProjectDueDateChange={setProjectDueDate}
            onSelectedMembersChange={handleSelectedMembersChange}
            onSubmit={handleGenerateTimeline}
            onLoadFromSupabase={handleLoadSupabaseTimeline}
          />
        </div>

        <RightActionNav />
      </div>

      {timeline ? (
        <TimelinePreview
          title={timeline.title}
          steps={timeline.steps}
          isAdjustMode={isAdjustMode}
          selectedTask={selectedTask}
          isSubmittingAdjustment={isAdjusting}
          adjustError={adjustError}
          suggestion={pendingSuggestion}
          history={aiHistory}
          onOpenAdjust={() => {
            setIsAdjustMode(true);
            setSelectedTask(null);
            setAdjustError("");
          }}
          onCancelAdjust={() => {
            setIsAdjustMode(false);
            setSelectedTask(null);
            setAdjustError("");
          }}
          onSelectTask={(selection) => {
            setSelectedTask(selection);
            setAdjustError("");
          }}
          onSubmitAdjustment={handleAdjustTasks}
          onApplySuggestion={() => {
            if (pendingSuggestion) {
              setTimeline(pendingSuggestion.adjustedTimeline);
            }
            setPendingSuggestion(null);
            setIsAdjustMode(false);
            setSelectedTask(null);
            setAdjustError("");
          }}
          onModifySuggestion={() => {
            setPendingSuggestion(null);
            setIsAdjustMode(true);
          }}
          onCloseSuggestion={() => {
            setPendingSuggestion(null);
          }}
          onClose={handleCloseTimeline}
        />
      ) : null}
    </main>
  );
}

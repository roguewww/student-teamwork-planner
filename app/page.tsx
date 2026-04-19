"use client";

import { useState } from "react";
import { AssignmentForm } from "@/components/assignment-form";
import { ProjectSidebar } from "@/components/project-sidebar";
import { RightActionNav } from "@/components/right-action-nav";
import { TimelinePreview } from "@/components/timeline-preview";
import type { AdjustSuggestionResponse, TimelineResponse } from "@/lib/timeline";

type SelectedTask = {
  stepIndex: number;
  assignee: string;
  taskLabel: string;
};

export default function HomePage() {
  const [assignment, setAssignment] = useState(
    "Develop a marketing and launch plan for a new student-focused campus fitness app.",
  );
  const [timeline, setTimeline] = useState<TimelineResponse | null>(null);
  const [isAdjustMode, setIsAdjustMode] = useState(false);
  const [selectedTask, setSelectedTask] = useState<SelectedTask | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isAdjusting, setIsAdjusting] = useState(false);
  const [error, setError] = useState("");
  const [adjustError, setAdjustError] = useState("");
  const [pendingSuggestion, setPendingSuggestion] =
    useState<AdjustSuggestionResponse | null>(null);
  const [aiHistory, setAiHistory] = useState<
    Array<{ userMessage: string; aiSuggestion: string }>
  >([]);

  async function handleGenerateTimeline() {
    setIsGenerating(true);
    setError("");

    try {
      const response = await fetch("/api/generate-timeline", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ assignment }),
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

  async function handleAdjustTasks(feedback: string) {
    if (!timeline || !selectedTask) {
      setAdjustError("Please click one of your bold tasks first.");
      return;
    }

    setIsAdjusting(true);
    setAdjustError("");

    try {
      const response = await fetch("/api/adjust-tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          feedback,
          timeline,
          selectedStepIndex: selectedTask.stepIndex,
          selectedAssignee: selectedTask.assignee,
          selectedTaskLabel: selectedTask.taskLabel,
        }),
      });

      const data = (await response.json()) as
        | AdjustSuggestionResponse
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

      setPendingSuggestion(data);
      setAiHistory((current) => [
        ...current,
        {
          userMessage: feedback,
          aiSuggestion: data.suggestionBody,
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
    setError("");
    setAdjustError("");
    setIsAdjustMode(false);
    setSelectedTask(null);
    setPendingSuggestion(null);
    setAiHistory([]);
  }

  return (
    <main className="min-h-screen bg-white text-ink">
      <div className="mx-auto flex min-h-screen w-full max-w-[1200px] items-start justify-between gap-10 px-8 py-12 lg:px-10 lg:py-20">
        <ProjectSidebar />

        <div className="flex min-h-[680px] min-w-0 flex-1 flex-col justify-between gap-12">
          <AssignmentForm
            assignment={assignment}
            isLoading={isGenerating}
            error={error}
            onAssignmentChange={setAssignment}
            onSubmit={handleGenerateTimeline}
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

"use client";

import { useEffect, useState } from "react";
import {
  CURRENT_USER,
  TEAM_MEMBERS,
  type SelectedTimelineTask,
  type TimelineStep,
} from "@/lib/timeline";

type TimelineOverviewProps = {
  steps: TimelineStep[];
  isAdjustMode?: boolean;
  selectedTask?: SelectedTimelineTask | null;
  onSelectMyTask?: (selection: SelectedTimelineTask) => void;
};

export function TimelineOverview({
  steps,
  isAdjustMode = false,
  selectedTask = null,
  onSelectMyTask,
}: TimelineOverviewProps) {
  const [expandedSteps, setExpandedSteps] = useState<Record<number, boolean>>(
    {},
  );

  useEffect(() => {
    setExpandedSteps(
      Object.fromEntries(steps.map((_, index) => [index, true])) as Record<
        number,
        boolean
      >,
    );
  }, [steps]);

  function toggleStep(index: number) {
    setExpandedSteps((current) => ({
      ...current,
      [index]: !current[index],
    }));
  }

  return (
    <div className="relative mt-8 flex flex-col gap-0">
      <div className="absolute left-2 top-4 bottom-4 w-px bg-[#bdbdbd]" />

      {steps.map((step, index) => {
        const isExpanded = expandedSteps[index];

        return (
          <div
            key={`${step.title}-${index}`}
            className="relative flex gap-6 pb-6"
          >
            <div className="relative w-4 shrink-0">
              <div className="absolute left-1/2 top-4 h-4 w-4 -translate-x-1/2 rounded-full bg-[#d9d9d9]" />
            </div>

            <div className="min-w-0 flex-1 space-y-0">
              <button
                type="button"
                onClick={() => toggleStep(index)}
                className="flex w-full items-center justify-between gap-4 py-4 text-left"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-4">
                  <h2 className="text-[16px] font-semibold leading-5 text-[#0d0d12]">
                    {step.title}
                  </h2>
                  <div className="flex items-center gap-1">
                    {TEAM_MEMBERS.map((member) => (
                      <span
                        key={`${step.title}-${member}`}
                        title={member}
                        className="h-7 w-7 rounded-full border-2 border-black bg-[#e5e7eb]"
                      />
                    ))}
                  </div>
                  <p className="text-xs text-[#737d8f]">{step.dueLabel}</p>
                </div>
                <span className="shrink-0 text-lg text-[#0d0d12]">
                  {isExpanded ? "∨" : "›"}
                </span>
              </button>

              <div className="border-t-2 border-black" />

              {isExpanded ? (
                <div className="bg-[#f9fafb] px-4 py-4">
                  <div className="space-y-3">
                    {step.tasks.map((task) => {
                      const isMyTask = task.assignee === CURRENT_USER;
                      const isSelectedTask =
                        isMyTask &&
                        selectedTask?.stepIndex === index &&
                        selectedTask.assignee_name === task.assignee &&
                        selectedTask.title === task.taskLabel;

                      const rowClassName = [
                        "flex w-full items-center gap-3 text-sm text-[#0d0d12]",
                        isAdjustMode && isMyTask ? "cursor-pointer" : "",
                        isSelectedTask ? "rounded-md bg-white px-2 py-1" : "",
                      ]
                        .filter(Boolean)
                        .join(" ");

                      const rowContent = (
                        <>
                          <span className="h-4 w-4 shrink-0 border-2 border-black" />
                          <span className="h-7 w-7 shrink-0 rounded-full border-2 border-black" />
                          <span>{task.assignee}</span>
                          <span className={isMyTask ? "font-semibold" : ""}>
                            {task.taskLabel}
                          </span>
                          {task.dueLabel ? (
                            <span className="text-xs text-[#737d8f]">
                              {task.dueLabel}
                            </span>
                          ) : null}
                        </>
                      );

                      return isAdjustMode && isMyTask ? (
                        <button
                          key={`${step.title}-${task.sourceTask?.id ?? `${task.assignee}-${task.taskLabel}`}`}
                          type="button"
                          onClick={() => {
                            const sourceTask = task.sourceTask;
                            const selection: SelectedTimelineTask = sourceTask
                              ? {
                                  ...sourceTask,
                                  stepIndex: index,
                                }
                              : {
                                  id: -1,
                                  project_id: -1,
                                  phase_id: -1,
                                  assignee_id: null,
                                  assignee_name: task.assignee,
                                  title: task.taskLabel,
                                  due_date: null,
                                  stepIndex: index,
                                };

                            onSelectMyTask?.(selection);
                          }}
                          className={rowClassName}
                        >
                          {rowContent}
                        </button>
                      ) : (
                        <div
                          key={`${step.title}-${task.sourceTask?.id ?? `${task.assignee}-${task.taskLabel}`}`}
                          className={rowClassName}
                        >
                          {rowContent}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="py-3 text-sm text-[#0d0d12]">
                  {step.tasks
                    .map((task) => `${task.assignee}: ${task.taskLabel}`)
                    .join(" / ")}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

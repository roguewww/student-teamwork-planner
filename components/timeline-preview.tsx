"use client";

import { useState } from "react";
import type { AdjustSuggestionResponse, TimelineStep } from "@/lib/timeline";
import { TimelineOverview } from "@/components/timeline-overview";

type SelectedTask = {
  stepIndex: number;
  assignee: string;
  taskLabel: string;
};

type TimelinePreviewProps = {
  title: string;
  steps: TimelineStep[];
  isAdjustMode: boolean;
  selectedTask: SelectedTask | null;
  isSubmittingAdjustment: boolean;
  adjustError: string;
  suggestion: AdjustSuggestionResponse | null;
  history: Array<{
    userMessage: string;
    aiSuggestion: string;
  }>;
  onOpenAdjust: () => void;
  onCancelAdjust: () => void;
  onSelectTask: (selection: SelectedTask) => void;
  onSubmitAdjustment: (feedback: string) => Promise<void>;
  onApplySuggestion: () => void;
  onModifySuggestion: () => void;
  onCloseSuggestion: () => void;
  onClose: () => void;
};

export function TimelinePreview({
  title,
  steps,
  isAdjustMode,
  selectedTask,
  isSubmittingAdjustment,
  adjustError,
  suggestion,
  history,
  onOpenAdjust,
  onCancelAdjust,
  onSelectTask,
  onSubmitAdjustment,
  onApplySuggestion,
  onModifySuggestion,
  onCloseSuggestion,
  onClose,
}: TimelinePreviewProps) {
  const [feedback, setFeedback] = useState("");
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  async function handleSubmit() {
    await onSubmitAdjustment(feedback);
  }

  return (
    <div className="fixed inset-0 z-20 bg-black/10 px-4 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto flex h-full w-full max-w-[1200px] items-start justify-center">
        <div className="max-h-full w-full max-w-[960px] overflow-y-auto border border-black/10 bg-white px-10 py-10 shadow-[0_24px_64px_rgba(15,23,42,0.18)] lg:px-16">
          <div className="flex items-center justify-between">
            <h1 className="text-[26px] font-semibold leading-[1.2] text-[#0d0d12]">
              {title}
            </h1>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center border-2 border-black text-sm text-[#0d0d12]"
            >
              X
            </button>
          </div>

          <TimelineOverview
            steps={steps}
            isAdjustMode={isAdjustMode}
            selectedTask={selectedTask}
            onSelectMyTask={onSelectTask}
          />

          <div className="flex flex-col gap-4 pt-2">
            <p className="text-sm text-[#0d0d12]">
              Your tasks have been assigned based on your background.
            </p>

            {isAdjustMode ? (
              <div className="flex flex-col gap-[15px]">
                {selectedTask ? (
                  <p className="pt-4 text-sm text-[#0d0d12]">
                    Adjusting: {selectedTask.taskLabel}
                  </p>
                ) : null}

                <div className="border-2 border-black">
                  <div className="flex items-start justify-between">
                    <textarea
                      value={feedback}
                      onChange={(event) => setFeedback(event.target.value)}
                      placeholder="How would you like to change this?"
                      rows={3}
                      className="min-h-[50px] flex-1 resize-none border-0 px-4 py-3 text-sm leading-5 text-[#0d0d12] outline-none placeholder:text-[#737d8f]"
                    />
                    <button
                      type="button"
                      onClick={() => setIsHistoryOpen(true)}
                      className="flex items-center px-4 py-2"
                    >
                      <div className="h-[34px] w-[34px] bg-[#d9d9d9]" />
                    </button>
                  </div>
                </div>

                {adjustError ? (
                  <div className="text-sm text-red-700">{adjustError}</div>
                ) : null}

                <div className="flex justify-end gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setFeedback("");
                      onCancelAdjust();
                    }}
                    className="border-2 border-black px-4 py-2 text-sm text-[#0d0d12]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={isSubmittingAdjustment}
                    className="border-2 border-black bg-[#0a0a0a] px-4 py-2 text-sm text-white disabled:opacity-60"
                  >
                    {isSubmittingAdjustment ? "Sending..." : "Send"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex justify-end gap-4">
                <button
                  type="button"
                  onClick={onOpenAdjust}
                  className="border-2 border-black px-4 py-2 text-sm font-medium text-[#0d0d12]"
                >
                  Adjust my tasks
                </button>
                <button
                  type="button"
                  className="border-2 border-black bg-[#0a0a0a] px-4 py-2 text-sm font-medium text-white"
                >
                  Accept
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {suggestion ? (
        <div className="fixed inset-0 z-30 bg-black/10 px-4 py-8">
          <div className="mx-auto mt-10 w-full max-w-[400px] border border-black/10 bg-white p-10 shadow-[0_24px_64px_rgba(15,23,42,0.18)]">
            <div className="flex items-center justify-between">
              <h2 className="text-[26px] font-semibold leading-[1.2] text-[#0d0d12]">
                {suggestion.suggestionTitle}
              </h2>
              <button
                type="button"
                onClick={onCloseSuggestion}
                className="flex h-9 w-9 items-center justify-center border-2 border-black text-sm text-[#0d0d12]"
              >
                X
              </button>
            </div>

            <div className="mt-6 flex flex-col gap-4 text-sm leading-5 text-[#0d0d12]">
              <p className="max-w-[320px]">{suggestion.suggestionBody}</p>
              <p>{suggestion.assigneeNote}</p>
            </div>

            <div className="mt-6 flex justify-end gap-4">
              <button
                type="button"
                onClick={onApplySuggestion}
                className="border-2 border-black bg-[#0a0a0a] px-4 py-2 text-sm text-white"
              >
                Apply suggestion
              </button>
              <button
                type="button"
                onClick={onModifySuggestion}
                className="border-2 border-black px-4 py-2 text-sm font-medium text-[#0d0d12]"
              >
                Modify
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isHistoryOpen ? (
        <div className="fixed inset-0 z-30 bg-black/10 px-4 py-8">
          <div className="mx-auto mt-10 w-full max-w-[520px] border border-black/10 bg-white p-8 shadow-[0_24px_64px_rgba(15,23,42,0.18)]">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-[#0d0d12]">
                AI Conversation History
              </h2>
              <button
                type="button"
                onClick={() => setIsHistoryOpen(false)}
                className="flex h-9 w-9 items-center justify-center border-2 border-black text-sm text-[#0d0d12]"
              >
                X
              </button>
            </div>

            <div className="mt-6 space-y-4">
              {history.length === 0 ? (
                <p className="text-sm text-[#737d8f]">
                  No previous AI conversation yet.
                </p>
              ) : (
                history.map((entry, index) => (
                  <div
                    key={`${entry.userMessage}-${index}`}
                    className="space-y-2 border border-[#e5e7eb] bg-[#f9fafb] p-4"
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#737d8f]">
                      You
                    </p>
                    <p className="text-sm text-[#0d0d12]">{entry.userMessage}</p>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#737d8f]">
                      AI
                    </p>
                    <p className="text-sm text-[#0d0d12]">{entry.aiSuggestion}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

import { useEffect, useState } from "react";
import {
  AVAILABLE_TEAM_MEMBERS,
  type TeamMember,
} from "@/lib/team-members";

type AssignmentFormProps = {
  assignment: string;
  projectDueDate: string;
  selectedMembers: TeamMember[];
  planNeedsRefresh: boolean;
  isLoading: boolean;
  isSupabaseLoading: boolean;
  error: string;
  supabaseError: string;
  onAssignmentChange: (value: string) => void;
  onProjectDueDateChange: (value: string) => void;
  onSelectedMembersChange: (members: TeamMember[]) => void;
  onSubmit: () => void;
  onLoadFromSupabase: () => void;
};

export function AssignmentForm({
  assignment,
  projectDueDate,
  selectedMembers,
  planNeedsRefresh,
  isLoading,
  isSupabaseLoading,
  error,
  supabaseError,
  onAssignmentChange,
  onProjectDueDateChange,
  onSelectedMembersChange,
  onSubmit,
  onLoadFromSupabase,
}: AssignmentFormProps) {
  const [isDueDateInputVisible, setIsDueDateInputVisible] = useState(
    Boolean(projectDueDate),
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const selectedMemberIds = new Set(selectedMembers.map((member) => member.id));
  const searchResults = AVAILABLE_TEAM_MEMBERS.filter((user) => {
    const matchesQuery =
      !normalizedSearchQuery ||
      user.name.toLowerCase().includes(normalizedSearchQuery) ||
      user.email.toLowerCase().includes(normalizedSearchQuery);

    return matchesQuery && !selectedMemberIds.has(user.id);
  });

  useEffect(() => {
    if (projectDueDate) {
      setIsDueDateInputVisible(true);
    }
  }, [projectDueDate]);

  function addMember(user: TeamMember) {
    if (selectedMembers.some((member) => member.id === user.id)) {
      return;
    }

    onSelectedMembersChange([...selectedMembers, user]);
    setSearchQuery("");
  }

  function removeMember(targetId: number) {
    onSelectedMembersChange(
      selectedMembers.filter((user) => user.id !== targetId),
    );
  }

  return (
    <section className="flex w-full max-w-[730px] flex-col gap-20">
      <div className="space-y-20">
        <div className="space-y-12">
          <h1 className="text-[26px] font-semibold leading-[1.2] text-[#0d0d12]">
            Add Project
          </h1>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-[18px] font-semibold text-[#0d0d12]">
                Assignment
              </h2>

              <div className="flex flex-wrap items-center gap-3">
                {isDueDateInputVisible ? (
                  <input
                    id="project-due-date"
                    name="project-due-date"
                    type="date"
                    value={projectDueDate || ""}
                    onChange={(event) => onProjectDueDateChange(event.target.value)}
                    className="h-10 border-2 border-black px-3 text-sm text-[#0d0d12] outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsDueDateInputVisible(true)}
                    className="border-2 border-black px-4 py-2 text-sm text-[#0d0d12]"
                  >
                    +Add due date
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="assignment"
              name="assignment"
              rows={6}
              suppressHydrationWarning
              value={assignment}
              onChange={(event) => onAssignmentChange(event.target.value)}
              placeholder="[Add your assignment description here]"
              className="min-h-[124px] w-full border-2 border-black px-4 py-4 text-sm leading-5 text-[#0d0d12] outline-none placeholder:text-[#6b7280]"
            />
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <h2 className="text-[18px] font-semibold text-[#0d0d12]">
                Team members
              </h2>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen((isOpen) => !isOpen)}
                  className="border-2 border-black px-4 py-2 text-sm text-[#0d0d12]"
                >
                  +Add Members
                </button>

                {isDropdownOpen ? (
                  <div className="absolute left-0 top-full z-10 mt-3 w-[360px] max-w-[calc(100vw-48px)] border-2 border-black bg-white p-3 shadow-[0_12px_28px_rgba(15,23,42,0.12)]">
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Search team members..."
                      className="h-10 w-full border-2 border-black px-3 text-sm text-[#0d0d12] outline-none placeholder:text-[#737d8f]"
                    />

                    <div className="mt-3 max-h-[220px] overflow-y-auto">
                      {searchResults.length > 0 ? (
                        searchResults.map((user) => (
                          <button
                            key={user.id}
                            type="button"
                            onClick={() => addMember(user)}
                            className="flex w-full items-center gap-3 px-2 py-3 text-left hover:bg-[#f5f5f5]"
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-black text-xs font-medium text-[#0d0d12]">
                              {user.name.slice(0, 1)}
                            </span>
                            <span className="flex min-w-0 flex-col">
                              <span className="truncate text-sm font-medium text-[#0d0d12]">
                                {user.name}
                              </span>
                              <span className="truncate text-xs text-[#737d8f]">
                                {user.email}
                              </span>
                            </span>
                          </button>
                        ))
                      ) : (
                        <p className="px-2 py-3 text-sm text-[#737d8f]">
                          No matching members.
                        </p>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            {planNeedsRefresh ? (
              <p className="text-xs text-[#737d8f]">
                Team updated. Regenerate the plan to refresh assignments.
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-8">
              {selectedMembers.map((member) => (
                <div key={member.id} className="flex w-fit items-center">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-black text-[10px] font-medium text-[#0d0d12]">
                    {member.name.slice(0, 1)}
                  </span>
                  <span className="ml-2 text-sm text-[#0d0d12]">
                    {member.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeMember(member.id)}
                    className="ml-1 px-1 text-sm leading-none text-[#0d0d12]"
                    aria-label={`Remove ${member.name}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <h2 className="text-[18px] font-semibold text-[#0d0d12]">
                My weekly availability
              </h2>
              <button
                type="button"
                className="border-2 border-black px-4 py-2 text-sm text-[#0d0d12]"
              >
                +Import from calendar
              </button>
              <button
                type="button"
                className="border-2 border-black px-4 py-2 text-sm font-medium text-[#0d0d12]"
              >
                +Add
              </button>
            </div>

            <p className="text-xs text-[#94a3b8]">
              Group Availability: Monday 17:00 - 21:00 / Tuesday 10:00 - 12:00,
              15:00 - 18:00
            </p>
          </div>
        </div>

        {error ? (
          <div className="w-full border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {supabaseError ? (
          <div className="w-full border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {supabaseError}
          </div>
        ) : null}
      </div>

      <div className="flex w-full justify-center gap-4">
        <button
          type="button"
          onClick={onSubmit}
          disabled={isLoading}
          className="border-2 border-black px-4 py-2 text-sm text-[#0d0d12] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? "Generating..." : "Generate Plan"}
        </button>
        <button
          type="button"
          onClick={onLoadFromSupabase}
          disabled={isSupabaseLoading}
          className="border-2 border-black px-4 py-2 text-sm text-[#0d0d12] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSupabaseLoading ? "Loading..." : "Load from Supabase"}
        </button>
      </div>
    </section>
  );
}

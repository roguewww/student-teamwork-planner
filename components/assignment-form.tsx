type AssignmentFormProps = {
  assignment: string;
  isLoading: boolean;
  error: string;
  onAssignmentChange: (value: string) => void;
  onSubmit: () => void;
};

const teamMembers = ["Alex", "Bob", "Alice"];

export function AssignmentForm({
  assignment,
  isLoading,
  error,
  onAssignmentChange,
  onSubmit,
}: AssignmentFormProps) {
  return (
    <section className="flex w-full max-w-[730px] flex-col gap-20">
      <div className="space-y-20">
        <div className="space-y-12">
          <h1 className="text-[26px] font-semibold leading-[1.2] text-[#0d0d12]">
            Add Project
          </h1>

          <div className="space-y-3">
            <h2 className="text-[18px] font-semibold text-[#0d0d12]">
              Assignment
            </h2>
            <textarea
              id="assignment"
              name="assignment"
              rows={6}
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
              <button
                type="button"
                className="border-2 border-black px-4 py-2 text-sm text-[#0d0d12]"
              >
                +Add Members
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-8">
              {teamMembers.map((member) => (
                <div key={member} className="flex w-fit items-center gap-2">
                  <span className="h-6 w-6 rounded-full border-2 border-black" />
                  <span className="text-sm text-[#0d0d12]">{member}</span>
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
      </div>

      <div className="flex w-full justify-center">
        <button
          type="button"
          onClick={onSubmit}
          disabled={isLoading}
          className="border-2 border-black px-4 py-2 text-sm text-[#0d0d12] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? "Generating..." : "Generate Plan"}
        </button>
      </div>
    </section>
  );
}

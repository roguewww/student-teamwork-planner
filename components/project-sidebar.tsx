type ProjectLinkProps = {
  label: string;
};

function ProjectLink({ label }: ProjectLinkProps) {
  return (
    <button
      type="button"
      className="max-w-[176px] text-left text-[16px] font-semibold leading-5 text-[#0d0d12] whitespace-normal break-words"
    >
      {label}
    </button>
  );
}

function ProjectList() {
  return (
    <div className="flex flex-col items-start gap-4">
      <button
        type="button"
        className="flex items-center justify-center border-2 border-black px-4 py-2 text-[14px] font-medium leading-5 text-black"
      >
        +Add
      </button>

      <ProjectLink label="Eco project one" />
      <ProjectLink label="Career-explore project" />
      <ProjectLink label="AI project" />
    </div>
  );
}

export function ProjectSidebar() {
  return (
    <aside className="flex min-h-[691px] w-[176px] shrink-0 flex-col items-start gap-4">
      <p className="text-[18px] font-semibold leading-[22px] text-[#0d0d12]">
        Projects
      </p>
      <ProjectList />
    </aside>
  );
}

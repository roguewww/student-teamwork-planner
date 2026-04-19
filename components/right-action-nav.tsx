const actions = ["Discussion", "My Tasks", "Profile", "Notifications"];

export function RightActionNav() {
  return (
    <aside className="flex w-[120px] shrink-0 flex-col items-end gap-2 pt-1">
      {actions.map((action) => (
        <button
          key={action}
          type="button"
          className="w-full border-2 border-black px-4 py-2 text-sm font-medium text-ink"
        >
          {action}
        </button>
      ))}
    </aside>
  );
}

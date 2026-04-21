export type TeamMember = {
  id: number;
  name: string;
  email: string;
};

export const AVAILABLE_TEAM_MEMBERS: TeamMember[] = [
  { id: 1, name: "Alex", email: "alex@example.com" },
  { id: 2, name: "Bob", email: "bob@example.com" },
  { id: 3, name: "Alice", email: "alice@example.com" },
  { id: 4, name: "Jordan", email: "jordan@example.com" },
  { id: 5, name: "Taylor", email: "taylor@example.com" },
];

export const DEFAULT_SELECTED_MEMBERS = AVAILABLE_TEAM_MEMBERS.slice(0, 3);

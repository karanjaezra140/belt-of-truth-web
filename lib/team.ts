// The positions shown on the team page, in this order. Each one is shown even
// before someone is added to it in the Studio.
export const LEADERSHIP_ROLES = [
  { role: "Founder", emoji: "🌱" },
  { role: "Co-Founder", emoji: "🤝" },
  { role: "Chairperson of the Committee", emoji: "🧭" },
  { role: "Secretary", emoji: "📝" },
  { role: "Treasurer", emoji: "💰" },
  { role: "IT Officer", emoji: "💻" },
  { role: "Brand and Marketing Manager", emoji: "📣" },
] as const;

const OTHER_ROLES = ["Committee Member", "Mentor", "Volunteer"];
export const TEAM_ROLES: string[] = [...LEADERSHIP_ROLES.map(({ role }) => role), ...OTHER_ROLES];

export type TeamMember<Image = unknown> = {
  _id: string;
  role: string;
  name?: string;
  emoji?: string;
  photo?: Image;
  bio?: string;
};

/** People in role order, with an empty card for each leadership position not filled yet. */
export function arrangeTeam<Image>(people: TeamMember<Image>[]): TeamMember<Image>[] {
  const byRole = new Map<string, TeamMember<Image>[]>();
  for (const person of people) {
    if (!person.name || !person.role) continue;
    byRole.set(person.role, [...(byRole.get(person.role) ?? []), person]);
  }
  const leaders = LEADERSHIP_ROLES.flatMap(({ role, emoji }) => {
    const found = byRole.get(role) ?? [{ _id: `open-${role}`, role }];
    byRole.delete(role);
    return found.map((person) => ({ ...person, emoji }));
  });
  const others = [...byRole.values()]
    .flat()
    .sort((a, b) => TEAM_ROLES.indexOf(a.role) - TEAM_ROLES.indexOf(b.role));
  return [...leaders, ...others];
}
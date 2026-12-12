// Matches the server's utils/user.js#fullName; blank when both are missing.
export function fullName(user: { first_name?: string | null; last_name?: string | null }): string {
  return `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim();
}

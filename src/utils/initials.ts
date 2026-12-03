// One source so every avatar shows the same initials for a person.
export function personInitials(firstName?: string | null, lastName?: string | null, fallback = "PH") {
  const a = (firstName ?? "").trim().charAt(0);
  const b = (lastName ?? "").trim().charAt(0);
  return (a + b || fallback).toUpperCase();
}

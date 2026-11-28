export function extractFirstName(fullName?: string | null): string {
  const trimmed = (fullName ?? "").trim();
  if (!trimmed) return "";
  return trimmed.split(/\s+/)[0] ?? "";
}

export function formatDashboardGreeting(
  fullName: string | null | undefined,
  isFirstSession: boolean
): string {
  const firstName = extractFirstName(fullName);
  if (isFirstSession) {
    return firstName ? `Welcome, ${firstName}!` : "Welcome!";
  }
  return firstName ? `Welcome back, ${firstName}!` : "Welcome back!";
}

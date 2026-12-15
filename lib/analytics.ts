export function formatDayLabel(dateIso: string): string {
  const date = new Date(dateIso + "T00:00:00Z");
  return new Intl.DateTimeFormat("en-NG", { month: "short", day: "numeric", timeZone: "Africa/Lagos" }).format(date);
}

export function formatPercent(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

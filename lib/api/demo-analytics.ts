import type { AdminUserAnalyticsResponse, DailyUserStatPoint } from "../../types/api";

// Deterministic seeded daily stats for demo/stub mode (no backend). Values are
// realistic for a LASU Epe campus pilot and stable across refreshes.
const BASE_DAYS: DailyUserStatPoint[] = [
  { date: "2026-11-16", activeUsers: 18, rideRequests: 24, completedTrips: 14 },
  { date: "2026-11-17", activeUsers: 26, rideRequests: 35, completedTrips: 22 },
  { date: "2026-11-18", activeUsers: 31, rideRequests: 44, completedTrips: 29 },
  { date: "2026-11-19", activeUsers: 29, rideRequests: 40, completedTrips: 27 },
  { date: "2026-11-20", activeUsers: 34, rideRequests: 52, completedTrips: 35 },
  { date: "2026-11-21", activeUsers: 42, rideRequests: 61, completedTrips: 44 },
  { date: "2026-11-22", activeUsers: 12, rideRequests: 15, completedTrips: 9 },
  { date: "2026-11-23", activeUsers: 10, rideRequests: 12, completedTrips: 7 },
  { date: "2026-11-24", activeUsers: 37, rideRequests: 55, completedTrips: 38 },
  { date: "2026-11-25", activeUsers: 45, rideRequests: 68, completedTrips: 49 },
  { date: "2026-11-26", activeUsers: 48, rideRequests: 73, completedTrips: 53 },
  { date: "2026-11-27", activeUsers: 44, rideRequests: 66, completedTrips: 47 },
  { date: "2026-11-28", activeUsers: 52, rideRequests: 79, completedTrips: 58 },
  { date: "2026-11-29", activeUsers: 15, rideRequests: 18, completedTrips: 11 },
  { date: "2026-11-30", activeUsers: 13, rideRequests: 16, completedTrips: 10 },
  { date: "2026-12-01", activeUsers: 41, rideRequests: 60, completedTrips: 43 },
  { date: "2026-12-02", activeUsers: 49, rideRequests: 74, completedTrips: 54 },
  { date: "2026-12-03", activeUsers: 53, rideRequests: 81, completedTrips: 60 },
  { date: "2026-12-04", activeUsers: 47, rideRequests: 70, completedTrips: 51 },
  { date: "2026-12-05", activeUsers: 58, rideRequests: 88, completedTrips: 65 },
  { date: "2026-12-06", activeUsers: 21, rideRequests: 28, completedTrips: 18 },
  { date: "2026-12-07", activeUsers: 17, rideRequests: 22, completedTrips: 13 },
  { date: "2026-12-08", activeUsers: 46, rideRequests: 69, completedTrips: 50 },
  { date: "2026-12-09", activeUsers: 55, rideRequests: 84, completedTrips: 62 },
  { date: "2026-12-10", activeUsers: 61, rideRequests: 93, completedTrips: 69 },
  { date: "2026-12-11", activeUsers: 57, rideRequests: 86, completedTrips: 63 },
  { date: "2026-12-12", activeUsers: 63, rideRequests: 97, completedTrips: 72 },
  { date: "2026-12-13", activeUsers: 24, rideRequests: 31, completedTrips: 20 },
  { date: "2026-12-14", activeUsers: 19, rideRequests: 25, completedTrips: 16 },
  { date: "2026-12-15", activeUsers: 59, rideRequests: 90, completedTrips: 67 },
];

export function getSeedUserAnalytics(rangeDays: 7 | 14 | 30 = 14): AdminUserAnalyticsResponse {
  const safeRange: 7 | 14 | 30 = rangeDays === 7 || rangeDays === 30 ? rangeDays : 14;
  const days = BASE_DAYS.slice(-safeRange);
  const today = days[days.length - 1];
  const yesterday = days[days.length - 2];
  const todayUsers = today?.activeUsers ?? 0;
  const yesterdayUsers = yesterday?.activeUsers ?? 0;
  const total = days.reduce((sum, day) => sum + day.activeUsers, 0);
  const sevenDaySlice = days.slice(-7);
  const sevenDayAverage = sevenDaySlice.length
    ? Math.round((sevenDaySlice.reduce((sum, d) => sum + d.activeUsers, 0) / sevenDaySlice.length) * 10) / 10
    : 0;
  const peak = days.reduce<DailyUserStatPoint | null>((best, day) => {
    if (!best || day.activeUsers > best.activeUsers) return day;
    return best;
  }, null);
  const dayOverDayChangePct =
    yesterdayUsers === 0 ? (todayUsers > 0 ? 100 : 0) : ((todayUsers - yesterdayUsers) / yesterdayUsers) * 100;

  return {
    days,
    todayUsers,
    sevenDayAverage,
    peakDay: peak ? { date: peak.date, activeUsers: peak.activeUsers } : null,
    dayOverDayChangePct: Math.round(dayOverDayChangePct * 10) / 10,
    serverTime: new Date().toISOString(),
  };
}


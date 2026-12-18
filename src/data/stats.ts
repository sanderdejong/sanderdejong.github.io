import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import path from "node:path";
import boulderingSessions from "./bouldering-sessions.json";
import stravaData from "./strava.json";

const updatedDateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function getDataUpdatedAt(filename: string): { iso: string; label: string } {
  const relPath = path.join("src", "data", filename);
  const absPath = path.resolve(process.cwd(), relPath);
  let date: Date | null = null;

  try {
    const out = execFileSync(
      "git",
      ["log", "-1", "--format=%cI", "--", relPath],
      {
        cwd: process.cwd(),
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      },
    ).trim();
    if (out) date = new Date(out);
  } catch {
    // Fall back to filesystem mtime if git is unavailable.
  }

  if (!date || Number.isNaN(date.getTime())) {
    date = statSync(absPath).mtime;
  }

  return {
    iso: date.toISOString().slice(0, 10),
    label: updatedDateFmt.format(date),
  };
}

export interface GradeCount {
  grade: string;
  tops: number;
  flashes: number;
}

export interface MonthlySteps {
  month: string;
  /** Steps in thousands (e.g. 76.6 = 76.6k steps). */
  thousands: number;
  avgPerWalk: number;
  distanceKm: number;
}

const MONTH_SHORTS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function formatStepTotal(steps: number): string {
  if (steps >= 1_000_000) return `${(steps / 1_000_000).toFixed(2)}M`;
  if (steps >= 1_000) return `${(steps / 1_000).toFixed(1)}k`;
  return String(steps);
}

const GRADE_STEPS = ["A", "A+", "B", "B+", "C", "C+"];

function gradeRank(grade: string): number {
  const match = /^(\d+)([A-C]\+?)$/.exec(grade);
  if (!match) return Number.MAX_SAFE_INTEGER;
  return Number(match[1]) * 10 + GRADE_STEPS.indexOf(match[2]);
}

type BoulderSession = (typeof boulderingSessions.sessions)[number];
type WalkActivity = (typeof stravaData.activities)[number];

export function buildBoulderStat(
  year: number,
  sessions: readonly BoulderSession[] = boulderingSessions.sessions,
) {
  const prefix = `${year}-`;
  const yearSessions = sessions.filter((session) =>
    session.date.startsWith(prefix),
  );
  const byGrade = new Map<string, GradeCount>();

  for (const session of yearSessions) {
    for (const entry of session.grades) {
      const current = byGrade.get(entry.grade) ?? {
        grade: entry.grade,
        tops: 0,
        flashes: 0,
      };
      current.tops += entry.tops;
      current.flashes += entry.flashes;
      byGrade.set(entry.grade, current);
    }
  }

  const grades = [...byGrade.values()].sort(
    (a, b) =>
      gradeRank(a.grade) - gradeRank(b.grade) || a.grade.localeCompare(b.grade),
  );

  return {
    label: "Bouldering" as const,
    updatedAt: getDataUpdatedAt("bouldering-sessions.json"),
    sessions: yearSessions.length,
    grades: grades satisfies readonly GradeCount[],
  };
}

export function buildStepsStat(
  now: Date,
  activities: readonly WalkActivity[] = stravaData.activities,
) {
  const year = now.getFullYear();
  const prefix = `${year}-`;
  const yearActivities = activities.filter((activity) =>
    activity.date.startsWith(prefix),
  );
  const byMonth = new Map<
    number,
    { steps: number; distanceKm: number; walks: number }
  >();

  let totalSteps = 0;
  let totalKm = 0;

  for (const activity of yearActivities) {
    const steps = activity.steps ?? 0;
    totalSteps += steps;
    totalKm += activity.distanceKm;

    const monthIdx = Number(activity.date.slice(5, 7)) - 1;
    if (monthIdx < 0 || monthIdx > 11) continue;

    const current = byMonth.get(monthIdx) ?? {
      steps: 0,
      distanceKm: 0,
      walks: 0,
    };
    current.steps += steps;
    current.distanceKm += activity.distanceKm;
    current.walks += 1;
    byMonth.set(monthIdx, current);
  }

  const currentMonthIdx = now.getMonth();
  const monthly: MonthlySteps[] = [];
  for (let monthIdx = 0; monthIdx <= currentMonthIdx; monthIdx++) {
    const entry = byMonth.get(monthIdx);
    monthly.push({
      month: MONTH_SHORTS[monthIdx],
      thousands: entry ? +(entry.steps / 1_000).toFixed(1) : 0,
      avgPerWalk:
        entry && entry.walks > 0 ? Math.round(entry.steps / entry.walks) : 0,
      distanceKm: entry ? Math.round(entry.distanceKm) : 0,
    });
  }

  return {
    label: "Logged walks" as const,
    updatedAt: getDataUpdatedAt("strava.json"),
    value: formatStepTotal(totalSteps),
    avgPerWalk:
      yearActivities.length > 0
        ? Math.round(totalSteps / yearActivities.length)
        : 0,
    distanceKm: Math.round(totalKm),
    monthly: monthly satisfies readonly MonthlySteps[],
  };
}

export type { BoulderSession, WalkActivity };

const now = new Date();

export const boulderStat = buildBoulderStat(now.getFullYear());
export const stepsStat = buildStepsStat(now);

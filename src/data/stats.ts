import boulderingSessions from "./bouldering-sessions.json";
import stravaData from "./strava.json";

function formatStepTotal(steps: number): string {
  if (steps >= 1_000_000) return `${(steps / 1_000_000).toFixed(2)}M`;
  if (steps >= 1_000) return `${(steps / 1_000).toFixed(1)}k`;
  return String(steps);
}

type BoulderSession = (typeof boulderingSessions.sessions)[number];
type WalkActivity = (typeof stravaData.activities)[number];

function parseFontGrade(grade: string): number {
  const match = grade.trim().match(/^(\d+)([A-C])(\+?)$/i);
  if (!match) return -1;
  const level = Number(match[1]);
  const letter = match[2].toUpperCase().charCodeAt(0) - 65; // A=0, B=1, C=2
  const plus = match[3] === "+" ? 1 : 0;
  return level * 10 + letter * 2 + plus;
}

function buildBoulderStat(
  year: number,
  sessions: readonly BoulderSession[] = boulderingSessions.sessions,
) {
  const prefix = `${year}-`;
  const yearSessions = sessions.filter((session) =>
    session.date.startsWith(prefix),
  );

  let tops = 0;
  let flashes = 0;
  let highestGrade = "";
  let highestGradeScore = -1;
  for (const session of yearSessions) {
    for (const entry of session.grades) {
      tops += entry.tops;
      flashes += entry.flashes;
      if (entry.tops > 0 || entry.flashes > 0) {
        const score = parseFontGrade(entry.grade);
        if (score > highestGradeScore) {
          highestGradeScore = score;
          highestGrade = entry.grade;
        }
      }
    }
  }

  return {
    sessions: yearSessions.length,
    tops,
    flashes,
    highestGrade,
  };
}

function buildStepsStat(
  year: number,
  activities: readonly WalkActivity[] = stravaData.activities,
) {
  const prefix = `${year}-`;
  const yearActivities = activities.filter((activity) =>
    activity.date.startsWith(prefix),
  );

  let totalSteps = 0;
  for (const activity of yearActivities) {
    totalSteps += activity.steps ?? 0;
  }

  const avgPerWalk =
    yearActivities.length > 0
      ? Math.round(totalSteps / yearActivities.length)
      : 0;

  return {
    value: formatStepTotal(totalSteps),
    walks: yearActivities.length,
    avgPerWalkLabel: `${(avgPerWalk / 1_000).toFixed(1)}k`,
  };
}

const currentYear = new Date().getFullYear();

export const boulderStat = buildBoulderStat(currentYear);
export const stepsStat = buildStepsStat(currentYear);

import boulderingSessions from './bouldering-sessions.json';
import stravaData from './strava.json';

export interface GradeCount {
    grade: string;
    tops: number;
    flashes: number;
}

export interface MonthlyWalk {
    month: string;
    distanceKm: number;
    walks: number;
    movingTimeSec: number;
}

const MONTH_SHORTS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

const GRADE_STEPS = ['A', 'A+', 'B', 'B+', 'C', 'C+'];

function gradeRank(grade: string): number {
    const match = /^(\d+)([A-C]\+?)$/.exec(grade);
    if (!match) return Number.MAX_SAFE_INTEGER;
    return Number(match[1]) * 10 + GRADE_STEPS.indexOf(match[2]);
}

function buildBoulderStat(year: number) {
    const prefix = `${year}-`;
    const yearSessions = boulderingSessions.sessions.filter((session) => session.date.startsWith(prefix));
    const byGrade = new Map<string, GradeCount>();

    for (const session of yearSessions) {
        for (const entry of session.grades) {
            const current = byGrade.get(entry.grade) ?? { grade: entry.grade, tops: 0, flashes: 0 };
            current.tops += entry.tops;
            current.flashes += entry.flashes;
            byGrade.set(entry.grade, current);
        }
    }

    const grades = [...byGrade.values()].sort(
        (a, b) => gradeRank(a.grade) - gradeRank(b.grade) || a.grade.localeCompare(b.grade),
    );

    return {
        label: 'Bouldering' as const,
        sessions: yearSessions.length,
        grades: grades satisfies readonly GradeCount[],
    };
}

function buildWalkingStat(year: number) {
    const prefix = `${year}-`;
    const yearActivities = stravaData.activities.filter((activity) => activity.date.startsWith(prefix));
    const byMonth = new Map<number, MonthlyWalk>();

    let totalKm = 0;
    let totalMovingSec = 0;

    for (const activity of yearActivities) {
        totalKm += activity.distanceKm;
        totalMovingSec += activity.movingTimeSec;

        const monthIdx = Number(activity.date.slice(5, 7)) - 1;
        if (monthIdx < 0 || monthIdx > 11) continue;

        const current = byMonth.get(monthIdx) ?? {
            month: MONTH_SHORTS[monthIdx],
            distanceKm: 0,
            walks: 0,
            movingTimeSec: 0,
        };
        current.distanceKm += activity.distanceKm;
        current.walks += 1;
        current.movingTimeSec += activity.movingTimeSec;
        byMonth.set(monthIdx, current);
    }

    const monthly = [...byMonth.entries()]
        .sort(([a], [b]) => a - b)
        .map(([, entry]) => ({
            ...entry,
            distanceKm: +entry.distanceKm.toFixed(1),
        }));

    return {
        label: 'Walking' as const,
        distanceKm: +totalKm.toFixed(1),
        walks: yearActivities.length,
        movingTimeSec: totalMovingSec,
        monthly: monthly satisfies readonly MonthlyWalk[],
    };
}

const currentYear = new Date().getFullYear();

export const boulderStat = buildBoulderStat(currentYear);
export const walkingStat = buildWalkingStat(currentYear);

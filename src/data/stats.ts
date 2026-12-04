import boulderingSessions from './bouldering-sessions.json';

export interface GradeCount {
    grade: string;
    tops: number;
    flashes: number;
}

export interface MonthlySteps {
    month: string;
    /** Steps in thousands (e.g. 215 = 215k steps). */
    thousands: number;
}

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

export const boulderStat = buildBoulderStat(new Date().getFullYear());

export const stepsStat = {
    label: 'Walking',
    value: '2.41M',
    dailyAvg: 7_250,
    distanceKm: 1_830,
    monthly: [
        { month: 'Jan', thousands: 184 },
        { month: 'Feb', thousands: 172 },
        { month: 'Mar', thousands: 208 },
        { month: 'Apr', thousands: 226 },
        { month: 'May', thousands: 249 },
        { month: 'Jun', thousands: 264 },
        { month: 'Jul', thousands: 251 },
        { month: 'Aug', thousands: 238 },
        { month: 'Sep', thousands: 221 },
        { month: 'Oct', thousands: 209 },
        { month: 'Nov', thousands: 188 },
    ] satisfies readonly MonthlySteps[],
} as const;

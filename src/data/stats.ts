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

// Placeholder figures for the current year — update these values whenever you want to refresh the stats.
export const boulderStat = {
    label: 'Bouldering',
    sessions: 38,
    grades: [
        { grade: '5C+', tops: 34, flashes: 28 },
        { grade: '6A', tops: 46, flashes: 31 },
        { grade: '6A+', tops: 39, flashes: 21 },
        { grade: '6B', tops: 32, flashes: 14 },
        { grade: '6B+', tops: 19, flashes: 5 },
        { grade: '6C', tops: 9, flashes: 2 },
        { grade: '6C+', tops: 2, flashes: 0 },
    ] satisfies readonly GradeCount[],
} as const;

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

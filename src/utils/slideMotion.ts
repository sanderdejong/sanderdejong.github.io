export const SLIDE_DURATION_MS = 350;

// Mirrors --ease-entrance in tokens.css; JS needs the raw control points.

const [X1, Y1, X2, Y2] = [0.22, 0.82, 0.26, 1] as const;

export const SLIDE_EASING = `cubic-bezier(${X1}, ${Y1}, ${X2}, ${Y2})`;

const sampleCurve = (a: number, b: number, t: number) =>
  ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;

const sampleCurveDerivative = (a: number, b: number, t: number) =>
  (3 * (1 - 3 * b + 3 * a) * t + 2 * (3 * b - 6 * a)) * t + 3 * a;

export const easeSlide = (progress: number): number => {
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;

  let t = progress;
  for (let i = 0; i < 6; i++) {
    const dx = sampleCurve(X1, X2, t) - progress;
    if (Math.abs(dx) < 1e-6) break;
    const slope = sampleCurveDerivative(X1, X2, t);
    if (Math.abs(slope) < 1e-6) break;
    t = Math.max(0, Math.min(1, t - dx / slope));
  }

  return sampleCurve(Y1, Y2, t);
};

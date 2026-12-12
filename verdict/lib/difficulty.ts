import type {
  DifficultyEstimate,
  DifficultyFactor,
  DifficultyFactorKey,
  ModelAuditPayload,
} from "./contracts";

export const DIFFICULTY_WEIGHTS: Record<
  DifficultyFactorKey,
  { label: string; weight: number }
> = {
  reasoning: { label: "Algorithmic reasoning", weight: 0.3 },
  concepts: { label: "Prerequisites / concepts", weight: 0.25 },
  implementation: { label: "Implementation", weight: 0.2 },
  mathematics: { label: "Mathematics", weight: 0.15 },
  edgeCases: { label: "Edge cases", weight: 0.1 },
};

const LIMITATIONS_NOTE =
  "Uncalibrated Codeforces-style heuristic (S = 0.30*reasoning + 0.25*concepts + 0.20*implementation + 0.15*mathematics + 0.10*edgeCases; centre = round((800 + 16*S)/100)*100; range = centre ±200 clipped to 800–2600). Not an official rating.";

export function computeDifficultyEstimate(
  rawFactors: ModelAuditPayload["difficultyFactors"] | undefined,
  unavailableReason = "Model analysis unavailable to score difficulty factors."
): DifficultyEstimate {
  if (!rawFactors) {
    return {
      status: "unavailable",
      reason: unavailableReason,
      limitations: LIMITATIONS_NOTE,
    };
  }

  const keys = Object.keys(DIFFICULTY_WEIGHTS) as DifficultyFactorKey[];
  const factors: DifficultyFactor[] = keys.map((key) => {
    const meta = DIFFICULTY_WEIGHTS[key];
    const input = rawFactors[key];
    return {
      key,
      label: meta.label,
      weight: meta.weight,
      score: input.score,
      justification: input.justification,
    };
  });

  const weightedScore = factors.reduce(
    (sum, f) => sum + f.weight * f.score,
    0
  );

  const rawCentre = 800 + 16 * weightedScore;
  const centre = Math.min(2600, Math.max(800, Math.round(rawCentre / 100) * 100));
  const low = Math.max(800, centre - 200);
  const high = Math.min(2600, centre + 200);

  return {
    status: "available",
    factors,
    weightedScore: Number(weightedScore.toFixed(2)),
    centre,
    range: [low, high],
    uncertainty: "±200 heuristic band",
    limitations: LIMITATIONS_NOTE,
  };
}

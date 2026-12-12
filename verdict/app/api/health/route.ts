import { NextResponse } from "next/server";

export async function GET() {
  const modelConfigured = Boolean(
    process.env.MODEL_API_KEY || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
  );
  const runnerConfigured = Boolean(process.env.RUNNER_BASE_URL || process.env.JUDGE0_URL);

  return NextResponse.json(
    {
      status: modelConfigured && runnerConfigured ? "ok" : "degraded",
      modelConfigured,
      runnerConfigured,
      supportedLanguages: ["python3"],
    },
    { status: 200 }
  );
}

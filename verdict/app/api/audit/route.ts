import { NextResponse } from "next/server";
import { PACKAGE_LIMITS, ProblemPackageSchema } from "@/lib/contracts";
import { runAudit } from "@/lib/audit";

export async function POST(req: Request) {
  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return NextResponse.json({ error: "Failed to read request body." }, { status: 400 });
  }

  const byteLength = new TextEncoder().encode(rawText).length;
  if (byteLength > PACKAGE_LIMITS.MAX_PAYLOAD_BYTES) {
    return NextResponse.json(
      {
        error: `Request payload (${byteLength} bytes) exceeds ${PACKAGE_LIMITS.MAX_PAYLOAD_BYTES} byte limit.`,
      },
      { status: 413 }
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: "Malformed JSON request body." }, { status: 400 });
  }

  const validated = ProblemPackageSchema.safeParse(parsedJson);
  if (!validated.success) {
    return NextResponse.json(
      {
        error: "Problem package validation failed.",
        fieldErrors: validated.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  try {
    const report = await runAudit(validated.data);
    return NextResponse.json(report, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected audit failure";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

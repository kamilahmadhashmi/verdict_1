import { PACKAGE_LIMITS } from "./contracts";

export type RunnerRawStatus =
  | "completed"
  | "runtime_error"
  | "timeout"
  | "compile_error"
  | "service_failure"
  | "unavailable";

export interface RunnerExecutionResult {
  status: RunnerRawStatus;
  stdout: string;
  stderrSummary: string;
  runnerStatus?: string;
  submissionId?: string;
  durationMs?: number;
}

export interface RunnerAdapterOptions {
  baseUrl?: string;
  apiKey?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

const languageCache = new Map<string, number>();

function truncateUtf8(input: string, maxBytes: number): string {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(input);
  if (bytes.length <= maxBytes) return input;
  return new TextDecoder().decode(bytes.slice(0, maxBytes));
}

function buildAuthHeaders(apiKey: string): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
    headers["X-Auth-Token"] = apiKey;
  }
  return headers;
}

/**
 * Discovers Python 3 language ID from Judge0 `/languages` endpoint (v3.0 requirement).
 */
export async function discoverPython3LanguageId(
  baseUrl: string,
  apiKey: string,
  fetchImpl: typeof fetch
): Promise<number | null> {
  const cleanBase = baseUrl.replace(/\/$/, "");
  const cached = languageCache.get(cleanBase);
  if (cached !== undefined) return cached;

  try {
    const res = await fetchImpl(`${cleanBase}/languages`, {
      method: "GET",
      headers: buildAuthHeaders(apiKey),
      signal: AbortSignal.timeout(4_000),
    });
    if (!res.ok) return null;
    const langs = (await res.json()) as Array<{ id: number; name: string }>;
    const match = langs.find((l) => /python\s*\(?3/i.test(l.name));
    if (!match) return null;
    languageCache.set(cleanBase, match.id);
    return match.id;
  } catch {
    return null;
  }
}

export function clearLanguageCache(): void {
  languageCache.clear();
}

/**
 * Isolated Judge0 CE execution adapter. Never executes submitted code in the Next.js process.
 */
export async function executeIsolatedPython(
  code: string,
  stdin: string,
  options: RunnerAdapterOptions = {}
): Promise<RunnerExecutionResult> {
  const baseUrl = (options.baseUrl ?? process.env.RUNNER_BASE_URL ?? process.env.JUDGE0_URL ?? "").trim();
  if (!baseUrl) {
    return {
      status: "unavailable",
      stdout: "",
      stderrSummary: "Isolated runner (RUNNER_BASE_URL / JUDGE0_URL) is not configured on the server.",
    };
  }

  const apiKey = (options.apiKey ?? process.env.RUNNER_API_KEY ?? process.env.JUDGE0_API_KEY ?? "").trim();
  const timeoutMs = options.timeoutMs ?? 8_000;
  const fetchImpl = options.fetchImpl ?? fetch;
  const cleanBase = baseUrl.replace(/\/$/, "");
  const headers = buildAuthHeaders(apiKey);
  const started = Date.now();

  try {
    const languageId = await discoverPython3LanguageId(cleanBase, apiKey, fetchImpl);
    if (languageId === null) {
      return {
        status: "unavailable",
        stdout: "",
        stderrSummary: "Could not discover a Python 3 language ID from configured Judge0 /languages endpoint.",
        durationMs: Date.now() - started,
      };
    }

    const submitRes = await fetchImpl(
      `${cleanBase}/submissions?base64_encoded=false&wait=true`,
      {
        method: "POST",
        headers,
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          language_id: languageId,
          source_code: code,
          stdin,
          cpu_time_limit: 2,
          memory_limit: 128000,
        }),
      }
    );

    if (!submitRes.ok) {
      return {
        status: "service_failure",
        stdout: "",
        stderrSummary: `Judge0 HTTP ${submitRes.status}`,
        durationMs: Date.now() - started,
      };
    }

    let body = (await submitRes.json()) as {
      token?: string;
      stdout?: string | null;
      stderr?: string | null;
      compile_output?: string | null;
      status?: { id?: number; description?: string };
    };

    // Bounded polling if Judge0 returned In Queue (1) or Processing (2)
    let polls = 0;
    while (body.token && body.status?.id && body.status.id <= 2 && polls < 4) {
      polls++;
      await new Promise((r) => setTimeout(r, 350));
      const pollRes = await fetchImpl(
        `${cleanBase}/submissions/${encodeURIComponent(body.token)}?base64_encoded=false`,
        { method: "GET", headers, signal: AbortSignal.timeout(4_000) }
      );
      if (!pollRes.ok) break;
      body = (await pollRes.json()) as typeof body;
    }

    const statusId = body.status?.id ?? 0;
    const statusDesc = body.status?.description ?? "Unknown";
    const stdout = truncateUtf8(body.stdout ?? "", PACKAGE_LIMITS.MAX_IO_BYTES);
    const stderr = truncateUtf8(body.stderr ?? body.compile_output ?? "", 512);

    if (statusId === 3) {
      return {
        status: "completed",
        stdout,
        stderrSummary: stderr,
        runnerStatus: statusDesc,
        submissionId: body.token,
        durationMs: Date.now() - started,
      };
    }
    if (statusId === 5) {
      return {
        status: "timeout",
        stdout,
        stderrSummary: stderr || statusDesc,
        runnerStatus: statusDesc,
        submissionId: body.token,
        durationMs: Date.now() - started,
      };
    }
    if (statusId === 6) {
      return {
        status: "compile_error",
        stdout,
        stderrSummary: stderr || statusDesc,
        runnerStatus: statusDesc,
        submissionId: body.token,
        durationMs: Date.now() - started,
      };
    }
    return {
      status: statusId >= 7 && statusId <= 12 ? "runtime_error" : "service_failure",
      stdout,
      stderrSummary: stderr || statusDesc,
      runnerStatus: statusDesc,
      submissionId: body.token,
      durationMs: Date.now() - started,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Runner request failed";
    const isTimeout = msg.toLowerCase().includes("timeout") || msg.toLowerCase().includes("abort");
    return {
      status: isTimeout ? "timeout" : "service_failure",
      stdout: "",
      stderrSummary: msg.slice(0, 300),
      durationMs: Date.now() - started,
    };
  }
}

import type { AnalyzeRequest, AnalyzeResponse, FeedbackRequest } from "./types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

async function handleJson<ResponseType>(resp: Response): Promise<ResponseType> {
  if (!resp.ok) {
    let detail = "Request failed";
    try {
      const data = await resp.json();
      if (data && typeof data.detail === "string") {
        detail = data.detail;
      }
    } catch {
      // ignore JSON parse errors
    }
    throw new Error(detail);
  }
  return resp.json() as Promise<ResponseType>;
}

export async function analyzeText(payload: AnalyzeRequest): Promise<AnalyzeResponse> {
  const resp = await fetch(`${API_BASE_URL}/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return handleJson<AnalyzeResponse>(resp);
}

export async function sendFeedback(payload: FeedbackRequest): Promise<void> {
  const resp = await fetch(`${API_BASE_URL}/feedback`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  await handleJson<{ status: string }>(resp);
}


import { type LeadProblem, isLeadProblem, leadProblem } from "./clientErrors";

/** #198 (Q81): sending failed, for this reason; the form shows its words from Site text. */
export class LeadError extends Error {
  constructor(readonly problem: LeadProblem) {
    super(problem);
  }
}

export interface SubmitLeadPayload {
  name: string;
  email: string;
  phone?: string;
  service: string;
  serviceSlug?: string;
  slug?: string;
  message?: string;
}

export interface SubmitLeadResponse {
  success: boolean;
  message: string;
  data?: {
    id: string;
    referenceId: string;
    name: string;
    email: string;
    service: string;
    status: string;
    createdAt: string;
  };
}

export async function submitContactLead(
  payload: SubmitLeadPayload
): Promise<SubmitLeadResponse> {
  let response: Response;
  try {
    response = await fetch("/api/leads", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new LeadError("retry");
  }

  const result = (await response.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;

  if (!response.ok || !result?.success) {
    throw new LeadError(isLeadProblem(result?.problem) ? result.problem : leadProblem(response.status, result));
  }

  return result as unknown as SubmitLeadResponse;
}

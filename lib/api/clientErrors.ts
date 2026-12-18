import type { SiteText } from "../../payload-types";

/**
 * #198 (ADR-0029 Q81): why sending an enquiry failed, as the name of its words in Site text
 * ("When sending fails, by reason"); `failed` is the general "When sending failed". The visitor only
 * ever sees those words, never the CRM's own message.
 */
export type LeadProblem = (keyof SiteText["enquiryForm"]["problems"] & string) | "failed";

const PROBLEMS: readonly LeadProblem[] = ["retry", "tooMany", "duplicate", "badService", "serviceNeeded", "emailNeeded", "badEmail", "phoneLong", "messageLong", "nameLong", "failed"];

export const isLeadProblem = (value: unknown): value is LeadProblem => PROBLEMS.includes(value as LeadProblem);

function normalize(text: string): string {
  return text.trim().toLowerCase();
}

function firstMeaningfulMessage(data: Record<string, unknown> | null | undefined): string {
  if (!data) return "";

  const top = typeof data.message === "string" ? data.message.trim() : "";
  if (top && !["validation failed", "internal server error", "bad request"].includes(normalize(top))) {
    return top;
  }

  const errors = data.errors;
  if (!errors || typeof errors !== "object") return top || "";

  if (Array.isArray(errors)) {
    return errors
      .map((err) =>
        typeof err === "string"
          ? err.trim()
          : typeof err === "object" && err && "message" in err
            ? String((err as { message: unknown }).message).trim()
            : ""
      )
      .filter(Boolean)
      .join(" ");
  }

  return Object.values(errors as Record<string, unknown>)
    .map((val) => (typeof val === "string" ? val.trim() : ""))
    .filter(Boolean)
    .join(" ");
}

const TECHNICAL = ["sanity", "pipeline configuration", "temporarily unavailable", "service unavailable", "mongo", "cast error", "objectid", "jwt", "token", "cors", "stack", "enoent", "econnrefused"];

/** Which problem a CRM answer (and its HTTP status) means. */
export function leadProblem(status: number | undefined, data: Record<string, unknown> | null | undefined): LeadProblem {
  if (typeof status === "number" && status >= 500) return "retry";
  if (status === 429) return "tooMany";

  const lower = normalize(firstMeaningfulMessage(data));
  if (!lower) return "failed";
  const has = (...words: string[]) => words.some((word) => lower.includes(word));

  if (has("duplicate", "e11000", "already submitted", "already been submitted")) return "duplicate";
  if (has("invalid service", "service must exist", "emiratecorporateservice", "services catalog")) return "badService";
  if (has(...TECHNICAL)) return "retry";
  if (has("phone") && has("30", "max")) return "phoneLong";
  if (has("invalid email", "email address format")) return "badEmail";
  if (has("email") && has("required")) return "emailNeeded";
  if (has("service") && has("required")) return "serviceNeeded";
  if (has("message") && has("2000", "max")) return "messageLong";
  if (has("name") && has("exceed")) return "nameLong";
  return "failed";
}

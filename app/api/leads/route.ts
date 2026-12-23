import { NextRequest, NextResponse } from "next/server";
import { type LeadProblem, leadProblem } from "../../../lib/api/clientErrors";
import { crmHeaders } from "../../../lib/api/crmHeaders";

/** #198 (Q81): a refusal names its reason; the form shows that reason's words from Site text. */
const refuse = (problem: LeadProblem, status: number) => NextResponse.json({ success: false, problem }, { status });

function getBackendLeadsEndpoint(): string {
  const rawBase =
    process.env.BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:5000/api";
  const trimmed = rawBase.replace(/\/+$/, "");

  if (trimmed.endsWith("/api")) {
    return `${trimmed}/v1/public/leads`;
  }
  return `${trimmed}/api/v1/public/leads`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const name = String(body.name || "").trim();
    const nameParts = name.split(/\s+/);
    const firstName = nameParts[0] || "";
    const lastName = nameParts.slice(1).join(" ") || "";

    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const phone = body.phone ? String(body.phone).trim() : undefined;
    const service = String(
      body.service || body.businessActivity || ""
    ).trim();
    const serviceSlug =
      String(body.serviceSlug || body.slug || "").trim() || undefined;
    const message =
      body.message || body.request
        ? String(body.message || body.request).trim()
        : undefined;

    if (!email) {
      return refuse("emailNeeded", 400);
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return refuse("badEmail", 400);
    }

    if (!service) {
      return refuse("serviceNeeded", 400);
    }

    if (phone && phone.length > 30) {
      return refuse("phoneLong", 400);
    }

    // Payload aligned with foundx-crm-backend createPublicLeadSchema
    const backendPayload: Record<string, unknown> = {
      name: name || "Anonymous Client",
      ...(firstName && { firstName }),
      ...(lastName && { lastName }),
      email,
      ...(phone && { phone }),
      service,
      ...(serviceSlug && { serviceSlug, slug: serviceSlug }),
      ...(message && { message }),
      formData: {
        ...(typeof body.formData === "object" && body.formData
          ? body.formData
          : {}),
        ...(serviceSlug && { serviceSlug, slug: serviceSlug }),
      },
    };

    const endpoint = getBackendLeadsEndpoint();

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...crmHeaders(req),
      },
      body: JSON.stringify(backendPayload),
    });

    const data = (await response.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!response.ok) {
      return refuse(leadProblem(response.status, data), response.status >= 500 ? 500 : response.status);
    }

    return NextResponse.json(
      data || {
        success: true,
        message: "Lead submitted successfully",
      },
      { status: response.status }
    );
  } catch (error) {
    console.error("Error forwarding contact lead to CRM backend:", error);
    return refuse("retry", 500);
  }
}

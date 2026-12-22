"use client";

import { useEffect, useRef, useState } from "react";

import { useSiteText } from "@/components/common/SiteText";

import { useConsent } from "./useConsent";

import { CONSENT_COOKIE, CONSENT_MAX_AGE, TRACKING_COOKIES, type Consent } from "@/src/web/consent";

export const OPEN_CONSENT = "eh-consent-open";

// Removes Google and Meta cookies on this site and its parent domain. Cookies other sites set can't be reached.
const clearTracking = () => {
  const host = window.location.hostname;
  const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
  for (const name of document.cookie.split(";").map((c) => c.split("=")[0].trim())) {
    if (!TRACKING_COOKIES.some((t) => name === t || name.startsWith(`${t}_`))) continue;
    for (const domain of domains)
      document.cookie = `${name}=; Max-Age=0; Path=/${domain ? `; Domain=${domain}` : ""}`;
  }
};

// REQ-053, ADR-0026 W3: one question, "Accept" and "Reject" the same size. W4: kept 6 months.
// REQ-070: the answer is read in the browser, so the page can be made in advance.
export default function ConsentBanner() {
  const consent = useConsent();
  const t = useSiteText()?.cookieBanner;
  const answered = consent === "yes" || consent === "no";
  const [reopened, setOpen] = useState(false);
  // #252: part of the page made in advance, so it shows with the page and not after the scripts load. A visitor who
  // already answered never sees it: an inline script in the layout hides it before the first paint (see
  // `consentScript`), and once the browser has read the answer it is gone. "Cookie settings" opens it again.
  const open = !answered || reopened;
  const first = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLElement>(null);

  // #202 (ADR-0029 Q83): while the banner is open, the WhatsApp and Call buttons sit above it on phones.
  useEffect(() => {
    const root = document.documentElement;
    const banner = box.current;
    if (!open || !banner) return;
    const measure = () => root.style.setProperty("--consent-height", `${banner.offsetHeight + 12}px`);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(banner);
    return () => {
      watch.disconnect();
      root.style.removeProperty("--consent-height");
    };
  }, [open]);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_CONSENT, show);
    return () => window.removeEventListener(OPEN_CONSENT, show);
  }, []);
  useEffect(() => {
    if (open && answered) first.current?.focus();
  }, [open, answered]);

  const choose = (answer: Consent) => {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${CONSENT_COOKIE}=${answer}; Max-Age=${CONSENT_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
    if (answer === "no") clearTracking();
    // Reload so tracking starts, or stops, from a clean page.
    window.location.reload();
  };

  if (!open) return null;
  return (
    <section
      ref={box}
      data-consent-banner=""
      data-reopened={reopened ? "" : undefined}
      role="dialog"
      aria-labelledby="consent-title"
      aria-describedby="consent-text"
      onKeyDown={(e) => answered && e.key === "Escape" && setOpen(false)}
      className="fixed bottom-3 left-3 z-[90] w-[calc(100%-1.5rem)] max-w-sm rounded-2xl bg-white p-4 text-sm text-gray-800 shadow-2xl ring-1 ring-black/10 sm:bottom-5 sm:left-5"
    >
      <h2 id="consent-title" className="mb-1 font-semibold text-black">{t?.title}</h2>
      <p id="consent-text" className="mb-3 text-xs leading-relaxed text-gray-600">
        {t?.text}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button ref={first} type="button" onClick={() => choose("no")} className="rounded-full border border-black px-4 py-2 font-semibold text-black hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
          {t?.reject}
        </button>
        <button type="button" onClick={() => choose("yes")} className="rounded-full border border-black bg-black px-4 py-2 font-semibold text-white hover:bg-gray-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
          {t?.accept}
        </button>
      </div>
    </section>
  );
}

"use client";

import { useSyncExternalStore } from "react";

import { type Consent, CONSENT_COOKIE, readConsent } from "@/src/web/consent";

const noSubscription = () => () => {};
const fromCookie = () =>
  readConsent(document.cookie.split("; ").find((c) => c.startsWith(`${CONSENT_COOKIE}=`))?.split("=")[1]);

/**
 * REQ-053, REQ-070 (ADR-0029 Q12): the visitor's cookie answer, read in the browser, so every page can be
 * made in advance. `undefined` while the page is made, before the browser has looked.
 */
export const useConsent = (): Consent | null | undefined =>
  useSyncExternalStore<Consent | null | undefined>(noSubscription, fromCookie, () => undefined);

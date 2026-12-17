"use client";

import { createContext, useContext } from "react";

import type { SiteText } from "@/payload-types";

const Context = createContext<SiteText | null>(null);

/** REQ-066: the shared words from the "Site text" page, for every part of the page. */
export function SiteTextProvider({ text, children }: { text: SiteText | null; children: React.ReactNode }) {
  return <Context.Provider value={text}>{children}</Context.Provider>;
}

/** Null when the page was never published (or with no content source): then the words are left out. */
export const useSiteText = () => useContext(Context);

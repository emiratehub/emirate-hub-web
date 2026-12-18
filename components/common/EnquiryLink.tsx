"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { ENQUIRY_SECTION } from "@/src/web/enquiry";

type Props = { href: string; className?: string; style?: CSSProperties; children: ReactNode };

/**
 * #203: a link to the enquiry form (`enquiryHref`). When the form is already on this page it is also
 * scrolled into view, because a second click on the same address moves nothing by itself (#190).
 */
export default function EnquiryLink({ href, className, style, children }: Props) {
  return (
    <Link
      href={href}
      scroll={false}
      className={className}
      style={style}
      onClick={() => {
        const form = document.getElementById(ENQUIRY_SECTION);
        if (form) requestAnimationFrame(() => form.scrollIntoView({ behavior: "smooth" }));
      }}
    >
      {children}
    </Link>
  );
}

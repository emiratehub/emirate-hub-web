"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { ENQUIRY_SECTION } from "@/src/web/enquiry";

import type { ServiceDetail } from "./service-choice";

/** Chooses the service named in the address (`enquiryHref`) and brings the form into view. Moved out of ContactForm (#205). */
export default function ServiceFromAddress({ onSelectService }: { onSelectService: (service: ServiceDetail) => void }) {
  const searchParams = useSearchParams();

  useEffect(() => {
    const slugParam = searchParams.get("slug");
    const serviceParam = searchParams.get("service");
    if (slugParam || serviceParam) {
      onSelectService({ slug: slugParam || undefined, title: serviceParam || undefined });
      setTimeout(() => {
        document.getElementById(ENQUIRY_SECTION)?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  }, [searchParams, onSelectService]);

  return null;
}

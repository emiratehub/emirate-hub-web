"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import type { SelectOption } from "@/types/common/contactForm";

import { baseOptionsFrom, matchService, type ServiceDetail } from "./service-choice";

/** Fired by buttons elsewhere on the page to choose a service in the enquiry form. */
export const SELECT_SERVICE_EVENT = "select-contact-service";

/** The enquiry form's service list and the chosen one. Buttons can choose one with `SELECT_SERVICE_EVENT`. */
export function useServiceChoice(serviceOptions: SelectOption[], otherLabel: string) {
  const [chosen, setChosen] = useState("");
  const options = useMemo(() => baseOptionsFrom(serviceOptions, otherLabel), [serviceOptions, otherLabel]);

  const choose = useCallback(
    (detail: ServiceDetail) => {
      const value = matchService(detail, options);
      if (value) setChosen(value);
    },
    [options],
  );

  useEffect(() => {
    const onSelect = (event: Event) => {
      const { detail } = event as CustomEvent<ServiceDetail>;
      if (detail) choose(detail);
    };
    window.addEventListener(SELECT_SERVICE_EVENT, onSelect);
    return () => window.removeEventListener(SELECT_SERVICE_EVENT, onSelect);
  }, [choose]);

  return { options, chosen, setChosen, choose };
}

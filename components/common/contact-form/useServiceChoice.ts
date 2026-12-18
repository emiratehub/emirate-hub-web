"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import type { SelectOption } from "@/types/common/contactForm";

import { baseOptionsFrom, matchService, nextCustomOptions, withoutRepeats, type ServiceDetail } from "./service-choice";

/** Fired by buttons elsewhere on the page to choose a service in the enquiry form. */
export const SELECT_SERVICE_EVENT = "select-contact-service";

/** The enquiry form's service list and the chosen one. Buttons can choose one with `SELECT_SERVICE_EVENT`. */
export function useServiceChoice(serviceOptions: SelectOption[], otherLabel: string) {
  const [chosen, setChosen] = useState("");
  const [customOptions, setCustomOptions] = useState<SelectOption[]>([]);
  const baseOptions = useMemo(() => baseOptionsFrom(serviceOptions, otherLabel), [serviceOptions, otherLabel]);

  const choose = useCallback(
    (detail: ServiceDetail) => {
      const result = matchService(detail, baseOptions);
      if (!result) return;
      setCustomOptions((previous) => nextCustomOptions(previous, result));
      setChosen(result.value);
    },
    [baseOptions],
  );

  useEffect(() => {
    const onSelect = (event: Event) => {
      const { detail } = event as CustomEvent<ServiceDetail>;
      if (detail) choose(detail);
    };
    window.addEventListener(SELECT_SERVICE_EVENT, onSelect);
    return () => window.removeEventListener(SELECT_SERVICE_EVENT, onSelect);
  }, [choose]);

  const options = useMemo(() => withoutRepeats([...customOptions, ...baseOptions]), [customOptions, baseOptions]);
  return { options, chosen, setChosen, choose };
}

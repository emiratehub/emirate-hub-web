"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Where it comes from, in pixels: below (positive) or above (negative). */
  from?: number;
  /** Seconds to wait once it is in view, to show a row one after another. */
  delay?: number;
};

/**
 * #203: fades a part in when it scrolls into view, once. The page around it stays server-made: only
 * this small wrapper runs in the browser, and the motion itself is CSS (`.reveal` in globals.css),
 * which is skipped for visitors who ask for less motion.
 */
export default function Reveal({ children, className = "", style, from = 24, delay = 0 }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        watch.disconnect();
      },
      { rootMargin: "0px 0px -40px 0px" },
    );
    watch.observe(element);
    return () => watch.disconnect();
  }, []);

  return (
    <div
      ref={box}
      data-shown={shown || undefined}
      className={`reveal ${className}`}
      style={{ ...style, "--reveal-from": `${from}px`, "--reveal-delay": `${delay}s` } as CSSProperties}
    >
      {children}
    </div>
  );
}

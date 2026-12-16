"use client";

import { OPEN_CONSENT } from "./ConsentBanner";

// REQ-053: "Cookie settings" in the footer opens the question again.
export default function CookieSettingsLink({ style, className }: { style?: React.CSSProperties; className?: string }) {
  return (
    <button type="button" style={style} className={className} onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT))}>
      Cookie settings
    </button>
  );
}

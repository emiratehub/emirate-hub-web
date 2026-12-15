"use client";

import TryAgain from "@/components/common/TryAgain";

// A page failed but the header and footer did not: show the message inside them.
export default function Error({ retry }: { retry: () => void }) {
  return <TryAgain onRetry={retry} />;
}

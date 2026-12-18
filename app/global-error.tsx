"use client";

import { useSyncExternalStore } from "react";

import TryAgain from "@/components/common/TryAgain";

const never = () => () => {};
const inAdmin = () => window.location.pathname.startsWith("/admin");

// The website's layout itself failed (it reads the header and footer from
// Payload), so this page brings its own document and no site styles.
export default function GlobalError({ retry }: { retry: () => void }) {
  // #205: the admin's layout fails here too when the database is down.
  const forAdmin = useSyncExternalStore(never, inAdmin, () => false);
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <title>Please try again in a minute</title>
        <main>
          <TryAgain onRetry={retry} forAdmin={forAdmin} />
        </main>
      </body>
    </html>
  );
}

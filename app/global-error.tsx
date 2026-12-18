"use client";

import TryAgain from "@/components/common/TryAgain";

// The website's layout itself failed (it reads the header and footer from
// Payload), so this page brings its own document and no site styles.
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <title>Please try again in a minute</title>
        <main>
          <TryAgain onRetry={retry} />
        </main>
      </body>
    </html>
  );
}

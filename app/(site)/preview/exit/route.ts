import { draftMode } from "next/headers";

import { exitPreview } from "@/src/web/preview";

// REQ-007: the "Exit" link on the preview bar.
export async function GET(request: Request) {
  const draft = await draftMode();
  return exitPreview(request, { disable: () => draft.disable() });
}

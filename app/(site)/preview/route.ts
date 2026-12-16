import config from "@payload-config";
import { draftMode } from "next/headers";
import { getPayload } from "payload";

import { startPreview } from "@/src/web/preview";

// REQ-007: the Preview button and panel open this, then the page itself.
export async function GET(request: Request) {
  const draft = await draftMode();
  return startPreview(request, {
    enable: () => draft.enable(),
    signedIn: async () => {
      const payload = await getPayload({ config });
      return Boolean((await payload.auth({ headers: request.headers })).user);
    },
  });
}

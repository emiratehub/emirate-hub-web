"use client";

import { RefreshRouteOnSave } from "@payloadcms/live-preview-react";
import { usePathname, useRouter } from "next/navigation";

// REQ-007: shown only while an editor previews drafts. Saving a draft in Payload reloads this page,
// so the preview panel beside the form keeps up.
export default function PreviewBar({ serverURL }: { serverURL: string }) {
  const router = useRouter();
  const path = usePathname();
  return (
    <>
      <RefreshRouteOnSave refresh={() => router.refresh()} serverURL={serverURL} />
      <div
        role="status"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-3 rounded-full bg-black/90 px-4 py-2 text-xs font-semibold text-white shadow-lg"
      >
        <span>Preview: you are seeing drafts</span>
        <a href={`/preview/exit?path=${encodeURIComponent(path)}`} className="rounded-full bg-white px-3 py-1 text-black hover:bg-gray-200">
          Exit
        </a>
      </div>
    </>
  );
}

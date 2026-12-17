"use client";

import { useEffect } from "react";

import { useConsent } from "@/components/consent/useConsent";
import { type TrackingIds, trackingFor } from "@/src/web/consent";

// REQ-053: nothing loads until the visitor says "Accept" (read in the browser, REQ-070).
// The IDs were checked against their usual form in src/web/consent.ts, so they are safe inside a script.

const add = (id: string, code: string | null, src?: string) => {
  if (document.getElementById(id)) return;
  const script = document.createElement("script");
  script.id = id;
  if (src) {
    script.async = true;
    script.src = src;
  }
  if (code) script.text = code;
  document.head.appendChild(script);
};

export default function Analytics({ ids }: { ids: TrackingIds }) {
  const { tagManager, analytics, pixel } = trackingFor(useConsent() ?? null, ids);

  useEffect(() => {
    if (tagManager) {
      add(
        "google-tag-manager",
        `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${tagManager}');`,
      );
    }
    if (analytics) {
      add("google-analytics-loader", null, `https://www.googletagmanager.com/gtag/js?id=${analytics}`);
      add(
        "google-analytics",
        `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${analytics}');`,
      );
    }
    if (pixel) {
      add(
        "meta-pixel",
        `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel}');fbq('track','PageView');`,
      );
    }
  }, [tagManager, analytics, pixel]);

  return null;
}

import type { TrackingIds } from "@/src/web/consent";

// REQ-053: only rendered with IDs after the visitor says "Accept" (see src/web/consent.ts).
// The IDs were checked against their usual form there, so they are safe inside a script.

export function AnalyticsHead({ ids }: { ids: TrackingIds }) {
  const { tagManager, analytics, pixel } = ids;
  return (
    <>
      {tagManager && (
        <script
          id="google-tag-manager"
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${tagManager}');`,
          }}
        />
      )}
      {analytics && (
        <>
          <script async src={`https://www.googletagmanager.com/gtag/js?id=${analytics}`} />
          <script
            id="google-analytics"
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${analytics}');`,
            }}
          />
        </>
      )}
      {pixel && (
        <script
          id="meta-pixel"
          dangerouslySetInnerHTML={{
            __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel}');fbq('track','PageView');`,
          }}
        />
      )}
    </>
  );
}

export function AnalyticsBody({ ids }: { ids: TrackingIds }) {
  if (!ids.tagManager) return null;
  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${ids.tagManager}`}
        height="0"
        width="0"
        style={{ display: "none", visibility: "hidden" }}
      />
    </noscript>
  );
}

import RootLayout from "./(site)/layout";
import NotFound from "./(site)/not-found";

// Addresses that match nothing. The website and Payload have separate layouts,
// so Next.js needs to be told which one to use here.
import type { Metadata } from "next";
import { generateMetadata as siteMetadata } from "./(site)/layout";
import { NOT_FOUND_METADATA } from "@/src/web/seo";

export { viewport } from "./(site)/layout";

export async function generateMetadata(): Promise<Metadata> {
  const site = await siteMetadata();
  return { ...site, ...NOT_FOUND_METADATA, openGraph: { ...site.openGraph, url: undefined } };
}

export default function GlobalNotFound() {
  return (
    <RootLayout>
      <NotFound />
    </RootLayout>
  );
}

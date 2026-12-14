import RootLayout from "./(site)/layout";
import NotFound from "./(site)/not-found";

// Addresses that match nothing. The website and Payload have separate layouts,
// so Next.js needs to be told which one to use here.
export { generateMetadata, viewport } from "./(site)/layout";

export default function GlobalNotFound() {
  return (
    <RootLayout>
      <NotFound />
    </RootLayout>
  );
}

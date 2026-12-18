// REQ-015: shown when the database can't be reached and this page has never
// been read before (for example just after a release). It holds no company
// details, because those live in Payload too. Its words stay in code (ADR-0029 Q80).
// #205: in the admin, it says what is wrong, so an editor knows their work is safe.
export default function TryAgain({ onRetry, forAdmin = false }: { onRetry?: () => void; forAdmin?: boolean }) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "1rem",
        padding: "2rem",
        fontFamily: "system-ui, sans-serif",
        textAlign: "center",
        color: "#1f2937",
        background: "#ffffff",
      }}
    >
      <h1 style={{ fontSize: "1.75rem", fontWeight: 700, margin: 0 }}>
        Please try again in a minute
      </h1>
      <p style={{ margin: 0, color: "#4b5563" }}>
        {forAdmin
          ? "The admin can't reach its database. Nothing you saved is lost. If this keeps happening, the database needs to be restarted."
          : "This page is not available right now."}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          style={{
            padding: "0.75rem 1.5rem",
            borderRadius: "0.5rem",
            border: "1px solid #1f2937",
            background: "#ffffff",
            color: "#1f2937",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      )}
    </div>
  );
}

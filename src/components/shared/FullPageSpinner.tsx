// Centred spinner while auth or a session is resolving.
export function FullPageSpinner() {
  return (
    <div className="grid min-h-dvh place-items-center bg-bg">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-accent" />
    </div>
  );
}

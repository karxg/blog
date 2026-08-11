import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";

interface CompletionScreenProps {
  message: string;
  subMessage: string;
  allowAnotherResponse: boolean;
  onRestart?: () => void;
  /** If set, auto-redirects the respondent here a couple of seconds after landing on this screen. */
  redirectUrl?: string | null;
}

const REDIRECT_DELAY_MS = 2500;

export function CompletionScreen({ message, subMessage, allowAnotherResponse, onRestart, redirectUrl }: CompletionScreenProps) {
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    if (!redirectUrl) return;
    setRedirecting(true);
    const timer = setTimeout(() => {
      window.location.href = redirectUrl;
    }, REDIRECT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [redirectUrl]);

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
      <div className="max-w-md animate-rise-in">
        <div
          className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-success/10 text-2xl text-success animate-check-pop"
          aria-hidden
        >
          ✓
        </div>
        <h1
          className="text-balance text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl"
          style={{ fontFamily: "var(--font-heading)" }}
        >
          {message}
        </h1>
        <p className="mt-3 text-base text-text-secondary">{subMessage}</p>

        {redirectUrl ? (
          <p className="mt-4 text-sm text-text-tertiary">
            {redirecting ? "Taking you back…" : null}{" "}
            <a href={redirectUrl} className="font-medium text-accent underline underline-offset-2">
              Continue now
            </a>
          </p>
        ) : null}

        {allowAnotherResponse ? (
          <Button variant="secondary" className="mt-8" onClick={onRestart}>
            Submit another response
          </Button>
        ) : null}
      </div>
    </div>
  );
}

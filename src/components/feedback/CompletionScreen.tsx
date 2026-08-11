import { Button } from "@/components/ui/Button";

interface CompletionScreenProps {
  message: string;
  subMessage: string;
  allowAnotherResponse: boolean;
  onRestart?: () => void;
}

export function CompletionScreen({ message, subMessage, allowAnotherResponse, onRestart }: CompletionScreenProps) {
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

        {allowAnotherResponse ? (
          <Button variant="secondary" className="mt-8" onClick={onRestart}>
            Submit another response
          </Button>
        ) : null}
      </div>
    </div>
  );
}

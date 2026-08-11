export function UnavailableScreen({ message }: { message: string }) {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
      <div className="max-w-sm animate-fade-in">
        <p className="text-lg text-text-secondary">{message}</p>
      </div>
    </div>
  );
}

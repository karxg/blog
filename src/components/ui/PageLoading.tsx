/** Small, calm loading indicator — never a giant spinner (PRD section 52). */
export function PageLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="h-1 w-24 overflow-hidden rounded-full bg-border">
        <div className="h-full w-1/3 animate-[loading-slide_1.1s_ease-in-out_infinite] rounded-full bg-accent" />
      </div>
      <style>{`
        @keyframes loading-slide {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(300%); }
        }
      `}</style>
    </div>
  );
}

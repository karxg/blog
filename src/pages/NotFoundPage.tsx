import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
      <p className="text-sm font-medium text-text-tertiary">404</p>
      <h1 className="text-xl font-semibold text-text-primary">We couldn't find that page.</h1>
      <Link to="/admin" className="text-sm font-medium text-accent underline underline-offset-4">
        Back to dashboard
      </Link>
    </div>
  );
}

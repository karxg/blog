import { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/admin/ProtectedRoute";
import { PageLoading } from "@/components/ui/PageLoading";

// Route-level code splitting: the public respondent experience never pulls in
// the admin bundle, and vice versa (PRD section 44: keep the public page light).
const LoginPage = lazy(() => import("@/pages/LoginPage"));
const DashboardPage = lazy(() => import("@/pages/admin/DashboardPage"));
const ProjectsPage = lazy(() => import("@/pages/admin/ProjectsPage"));
const ProjectBuilderPage = lazy(() => import("@/pages/admin/ProjectBuilderPage"));
const ProjectResponsesPage = lazy(() => import("@/pages/admin/ProjectResponsesPage"));
const ProjectAnalyticsPage = lazy(() => import("@/pages/admin/ProjectAnalyticsPage"));
const AuditLogPage = lazy(() => import("@/pages/admin/AuditLogPage"));
const FeedbackPage = lazy(() => import("@/pages/public/FeedbackPage"));
const PreviewPage = lazy(() => import("@/pages/PreviewPage"));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<PageLoading />}>
          <Routes>
            <Route path="/" element={<Navigate to="/admin" replace />} />
            <Route path="/login" element={<LoginPage />} />

            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/projects"
              element={
                <ProtectedRoute>
                  <ProjectsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/projects/:id"
              element={
                <ProtectedRoute>
                  <ProjectBuilderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/projects/:id/responses"
              element={
                <ProtectedRoute>
                  <ProjectResponsesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/projects/:id/analytics"
              element={
                <ProtectedRoute>
                  <ProjectAnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/audit-log"
              element={
                <ProtectedRoute>
                  <AuditLogPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/preview/:id"
              element={
                <ProtectedRoute>
                  <PreviewPage />
                </ProtectedRoute>
              }
            />

            <Route path="/f/:slug" element={<FeedbackPage />} />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}

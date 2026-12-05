import { lazy, Suspense } from "react";
import { useLocation } from "react-router-dom";

const AuthPage = lazy(() => import("./pages/AuthPage"));
const BetaPage = lazy(() => import("./pages/BetaPage"));
const BetaAdminPage = lazy(() => import("./pages/BetaAdminPage"));
const BetaHubPage = lazy(() => import("./pages/BetaHubPage"));
const BetaManagementPage = lazy(() => import("./pages/BetaManagementPage"));
const BetaExitSurveyPage = lazy(() => import("./pages/BetaExitSurveyPage"));
const SpacePages = lazy(() => import("./SpacePages"));
const SitePrivateGate = lazy(() => import("./pages/SitePrivateGate"));

const authPaths = new Set(["/login", "/signup", "/forgot-password", "/reset-password"]);

export default function App() {
  const { pathname } = useLocation();
  const page = pathname === "/beta"
    ? <BetaPage />
    : pathname === "/beta-zone"
      ? <BetaHubPage />
      : pathname === "/beta-exit-survey"
        ? <BetaExitSurveyPage />
      : pathname === "/admin/beta-testing"
        ? <BetaManagementPage />
      : pathname === "/admin/beta"
        ? <BetaAdminPage />
      : authPaths.has(pathname)
        ? <AuthPage />
        : <SpacePages />;

  const publicDuringBeta = pathname === "/terms" || pathname === "/beta" || pathname === "/login" || pathname === "/signup" || pathname === "/forgot-password" || pathname === "/reset-password" || pathname === "/admin/beta" || pathname === "/admin/beta-testing";
  const gatedPage = publicDuringBeta ? page : <SitePrivateGate>{page}</SitePrivateGate>;

  return <Suspense fallback={<div className="app-loading" role="status">Opening your space…</div>}>{gatedPage}</Suspense>;
}

import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { LoadingSkeleton } from "@ratvic/ui";
import { CustomerShell } from "@/components/CustomerShell";
import { RequireAuth } from "@/components/RequireAuth";

const Login = lazy(() => import("@/pages/Login"));
const Overview = lazy(() => import("@/pages/Overview"));
const Reconciliation = lazy(() => import("@/pages/Reconciliation"));
const Approvals = lazy(() => import("@/pages/Approvals"));
const Documents = lazy(() => import("@/pages/Documents"));
const Agents = lazy(() => import("@/pages/Agents"));
const Automations = lazy(() => import("@/pages/Automations"));
const Integrations = lazy(() => import("@/pages/Integrations"));
const Analytics = lazy(() => import("@/pages/Analytics"));
const AuditLogs = lazy(() => import("@/pages/AuditLogs"));
const Settings = lazy(() => import("@/pages/Settings"));
const Users = lazy(() => import("@/pages/Users"));

const fallback = (
  <div className="py-16">
    <LoadingSkeleton rows={4} label="Loading" />
  </div>
);

const page = (Component: React.LazyExoticComponent<() => JSX.Element>) => (
  <Suspense fallback={fallback}>
    <Component />
  </Suspense>
);

export function App() {
  return (
    <Routes>
      <Route path="/login" element={page(Login)} />
      <Route
        element={
          <RequireAuth>
            <CustomerShell />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/overview" replace />} />
        <Route path="overview" element={page(Overview)} />
        <Route path="reconciliation" element={page(Reconciliation)} />
        <Route path="approvals" element={page(Approvals)} />
        <Route path="documents" element={page(Documents)} />
        <Route path="agents" element={page(Agents)} />
        <Route path="automations" element={page(Automations)} />
        <Route path="integrations" element={page(Integrations)} />
        <Route path="analytics" element={page(Analytics)} />
        <Route path="audit-logs" element={page(AuditLogs)} />
        <Route path="settings" element={page(Settings)} />
        <Route path="users" element={page(Users)} />
      </Route>
      <Route path="*" element={<Navigate to="/overview" replace />} />
    </Routes>
  );
}

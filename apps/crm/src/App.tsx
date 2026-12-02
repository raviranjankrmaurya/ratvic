import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { LoadingSkeleton } from "@ratvic/ui";
import { CrmShell } from "@/components/CrmShell";
import { RequireAuth } from "@/components/RequireAuth";

const Login = lazy(() => import("@/pages/Login"));
const Leads = lazy(() => import("@/pages/Leads"));
const Deals = lazy(() => import("@/pages/Deals"));
const Pipeline = lazy(() => import("@/pages/Pipeline"));
const Proposals = lazy(() => import("@/pages/Proposals"));
const Contacts = lazy(() => import("@/pages/Contacts"));
const Companies = lazy(() => import("@/pages/Companies"));
const Activities = lazy(() => import("@/pages/Activities"));
const Tasks = lazy(() => import("@/pages/Tasks"));
const Campaigns = lazy(() => import("@/pages/Campaigns"));
const Audience = lazy(() => import("@/pages/Audience"));
const Reports = lazy(() => import("@/pages/Reports"));

const fallback = <div className="py-16"><LoadingSkeleton rows={4} label="Loading" /></div>;
const page = (C: React.LazyExoticComponent<() => JSX.Element>) => <Suspense fallback={fallback}><C /></Suspense>;

export function App() {
  return (
    <Routes>
      <Route path="/login" element={page(Login)} />
      <Route element={<RequireAuth><CrmShell /></RequireAuth>}>
        <Route index element={<Navigate to="/leads" replace />} />
        <Route path="leads" element={page(Leads)} />
        <Route path="deals" element={page(Deals)} />
        <Route path="pipeline" element={page(Pipeline)} />
        <Route path="proposals" element={page(Proposals)} />
        <Route path="contacts" element={page(Contacts)} />
        <Route path="companies" element={page(Companies)} />
        <Route path="activities" element={page(Activities)} />
        <Route path="tasks" element={page(Tasks)} />
        <Route path="campaigns" element={page(Campaigns)} />
        <Route path="audience" element={page(Audience)} />
        <Route path="reports" element={page(Reports)} />
      </Route>
      <Route path="*" element={<Navigate to="/leads" replace />} />
    </Routes>
  );
}

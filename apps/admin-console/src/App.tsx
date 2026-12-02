import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { LoadingSkeleton } from "@ratvic/ui";
import { ConsoleShell } from "@/components/ConsoleShell";
import { RequireAuth } from "@/components/RequireAuth";

const Login = lazy(() => import("@/pages/Login"));
const Overview = lazy(() => import("@/pages/Overview"));
const Organisations = lazy(() => import("@/pages/Organisations"));
const Users = lazy(() => import("@/pages/Users"));
const Products = lazy(() => import("@/pages/Products"));
const Agents = lazy(() => import("@/pages/Agents"));
const Integrations = lazy(() => import("@/pages/Integrations"));
const Projects = lazy(() => import("@/pages/Projects"));
const Cms = lazy(() => import("@/pages/Cms"));
const MediaLibrary = lazy(() => import("@/pages/MediaLibrary"));
const Billing = lazy(() => import("@/pages/Billing"));
const Support = lazy(() => import("@/pages/Support"));
const Audit = lazy(() => import("@/pages/Audit"));
const Configuration = lazy(() => import("@/pages/Configuration"));

const fallback = <div className="py-16"><LoadingSkeleton rows={4} label="Loading" /></div>;
const page = (C: React.LazyExoticComponent<() => JSX.Element>) => <Suspense fallback={fallback}><C /></Suspense>;

export function App() {
  return (
    <Routes>
      <Route path="/login" element={page(Login)} />
      <Route element={<RequireAuth><ConsoleShell /></RequireAuth>}>
        <Route index element={<Navigate to="/overview" replace />} />
        <Route path="overview" element={page(Overview)} />
        <Route path="organisations" element={page(Organisations)} />
        <Route path="users" element={page(Users)} />
        <Route path="products" element={page(Products)} />
        <Route path="agents" element={page(Agents)} />
        <Route path="integrations" element={page(Integrations)} />
        <Route path="projects" element={page(Projects)} />
        <Route path="cms" element={page(Cms)} />
        <Route path="media" element={page(MediaLibrary)} />
        <Route path="billing" element={page(Billing)} />
        <Route path="support" element={page(Support)} />
        <Route path="audit" element={page(Audit)} />
        <Route path="configuration" element={page(Configuration)} />
      </Route>
      <Route path="*" element={<Navigate to="/overview" replace />} />
    </Routes>
  );
}

import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";
import { LoadingSkeleton } from "@ratvic/ui";
import { SiteLayout } from "@/components/SiteLayout";

const Home = lazy(() => import("@/pages/Home"));
const About = lazy(() => import("@/pages/About"));
const Services = lazy(() => import("@/pages/Services"));
const ServiceDetail = lazy(() => import("@/pages/ServiceDetail"));
const Solutions = lazy(() => import("@/pages/Solutions"));
const SolutionDetail = lazy(() => import("@/pages/SolutionDetail"));
const Industries = lazy(() => import("@/pages/Industries"));
const IndustryDetail = lazy(() => import("@/pages/IndustryDetail"));
const CaseStudies = lazy(() => import("@/pages/CaseStudies"));
const CaseStudyDetail = lazy(() => import("@/pages/CaseStudyDetail"));
const Insights = lazy(() => import("@/pages/Insights"));
const ArticleDetail = lazy(() => import("@/pages/ArticleDetail"));
const Contact = lazy(() => import("@/pages/Contact"));
const BookConsultation = lazy(() => import("@/pages/BookConsultation"));
const Legal = lazy(() => import("@/pages/Legal"));
const NotFound = lazy(() => import("@/pages/NotFound"));

function RouteFallback() {
  return (
    <div className="mx-auto w-full max-w-container px-6 py-24 md:px-8">
      <LoadingSkeleton rows={5} label="Loading page" />
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route
          index
          element={
            <Suspense fallback={<RouteFallback />}>
              <Home />
            </Suspense>
          }
        />
        {[
          { path: "about", Component: About },
          { path: "services", Component: Services },
          { path: "services/:slug", Component: ServiceDetail },
          { path: "solutions", Component: Solutions },
          { path: "solutions/invoice-po-reconciliation", Component: SolutionDetail },
          { path: "industries", Component: Industries },
          { path: "industries/:slug", Component: IndustryDetail },
          { path: "case-studies", Component: CaseStudies },
          { path: "case-studies/:slug", Component: CaseStudyDetail },
          { path: "insights", Component: Insights },
          { path: "insights/:slug", Component: ArticleDetail },
          { path: "contact", Component: Contact },
          { path: "book-consultation", Component: BookConsultation },
          { path: "privacy", Component: Legal },
          { path: "terms", Component: Legal },
          { path: "*", Component: NotFound },
        ].map(({ path, Component }) => (
          <Route
            key={path}
            path={path}
            element={
              <Suspense fallback={<RouteFallback />}>
                <Component />
              </Suspense>
            }
          />
        ))}
      </Route>
    </Routes>
  );
}

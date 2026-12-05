import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "@ratvic/design-tokens/tokens.css";
import "./styles.css";
import { App } from "./App";
import { ToastProvider } from "@ratvic/ui";
import { AuthProvider } from "./lib/auth";
import { ClerkProviderIfConfigured } from "@ratvic/auth";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 15_000 } },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <ClerkProviderIfConfigured>
            <AuthProvider>
              <App />
            </AuthProvider>
          </ClerkProviderIfConfigured>
        </ToastProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </React.StrictMode>,
);

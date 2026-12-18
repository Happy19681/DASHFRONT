import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { AuthProvider } from "@/features/auth/AuthProvider";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { dashboardPages } from "@/app/navigation";
import DashboardPage from "@/features/dashboard/DashboardPage";
import { pageResources } from "@/features/resources/pageConfig";
import TransactionsPage from "@/features/transactions/TransactionsPage";
import LoginPage from "@/features/auth/LoginPage";
import ProtectedRoute from "@/features/auth/ProtectedRoute";

const DashboardResourcePage = lazy(() => import("@/features/resources/DashboardResourcePage"));
const MessagesPage = lazy(() => import("@/features/messages/MessagesPage"));
const SettingsPage = lazy(() => import("@/features/settings/SettingsPage"));

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<main className="grid min-h-[50svh] place-items-center text-sm text-muted-foreground">Loading page…</main>}>
        <Routes>
          <Route element={<LoginPage />} path="/login" />
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route index element={<DashboardPage />} />
              {dashboardPages.map((page) => (
                <Route
                  element={page.path === "/transactions"
                    ? <TransactionsPage />
                    : page.path === "/messages"
                      ? <MessagesPage />
                      : page.path === "/settings"
                        ? <SettingsPage />
                    : <DashboardResourcePage config={pageResources[page.path.slice(1)]} />}
                  key={page.path}
                  path={page.path}
                />
              ))}
              <Route path="*" element={<Navigate replace to="/" />} />
            </Route>
          </Route>
        </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

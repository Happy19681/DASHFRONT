import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "@/features/auth/useAuth";

function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <main className="grid min-h-svh place-items-center bg-background px-6 text-sm text-muted-foreground">
        Checking your sign-in…
      </main>
    );
  }

  if (!isAuthenticated) {
    return <Navigate replace state={{ from: location }} to="/login" />;
  }

  return <Outlet />;
}

export default ProtectedRoute;

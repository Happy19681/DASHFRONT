import { useEffect, useState } from "react";
import { Outlet } from "react-router";
import AppSidebar from "@/components/layout/AppSidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import { useAuth } from "@/features/auth/useAuth";

function DashboardLayout() {
  const { logout, user } = useAuth();
  const [theme, setTheme] = useState(() => {
    try {
      if (typeof window === "undefined") return "light";
      return window.localStorage.getItem("dashboard-theme") === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });
  const [userAvailability, setUserAvailability] = useState("Available");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
    try {
      window.localStorage.setItem("dashboard-theme", theme);
    } catch {
      // The selected theme still works for this session when storage is unavailable.
    }
  }, [theme]);

  function toggleAvailability() {
    setUserAvailability((current) => current === "Available" ? "Away" : "Available");
  }

  return (
    <div className="dashboard-theme min-h-svh bg-background font-sans text-foreground pl-[68px] lg:pl-[205px]">
      <AppSidebar
        onSignOut={logout}
        onToggleAvailability={toggleAvailability}
        userEmail={user.email}
        userAvailability={userAvailability}
      />
      <div className="min-w-0 flex-1">
        <DashboardHeader
          onSignOut={logout}
          onToggleAvailability={toggleAvailability}
          onToggleTheme={() => setTheme((current) => current === "dark" ? "light" : "dark")}
          onSearchQueryChange={setSearchQuery}
          searchQuery={searchQuery}
          theme={theme}
          userEmail={user.email}
          userAvailability={userAvailability}
        />
        <Outlet context={{ searchQuery, userEmail: user.email }} />
      </div>
    </div>
  );
}

export default DashboardLayout;

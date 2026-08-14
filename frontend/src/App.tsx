import { useEffect } from "react";
import { RouterProvider } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth.store";
import { router } from "@/routes/router";
import { Toaster } from "@/components/ui/toaster";
import { Spinner } from "@/components/ui/spinner";

/** Tries a silent refresh on boot so a page reload keeps the user logged in
 * (the refresh token lives in an httpOnly cookie; the access token never
 * touches localStorage). */
function useSessionBootstrap() {
  const hydrated = useAuthStore((s) => s.hydrated);
  const setSession = useAuthStore((s) => s.setSession);
  const setHydrated = useAuthStore((s) => s.setHydrated);

  useEffect(() => {
    let cancelled = false;

    apiClient
      .post("/auth/refresh")
      .then(({ data }) => {
        if (!cancelled) setSession({ accessToken: data.accessToken, user: data.user });
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setHydrated();
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return hydrated;
}

export function App() {
  const hydrated = useSessionBootstrap();

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-secondary">
        <Spinner className="size-6 text-muted-foreground" />
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  );
}

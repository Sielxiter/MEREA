"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./state/AuthProvider";

export default function HomePage() {
  const router = useRouter();
  const { isLoggedIn, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (isLoggedIn) {
        router.push("/dashboard");
      } else {
        router.push("/login");
      }
    }
  }, [isLoggedIn, isLoading, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950">
      <div className="text-zinc-500">Loading...</div>
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Truck, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../state/AuthProvider";

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoggedIn, user, isLoading } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (!isLoading && isLoggedIn && user) {
      router.push("/dashboard");
    }
  }, [isLoading, isLoggedIn, user, router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!username || !password) {
      setError("Please enter username and password");
      return;
    }

    const result = login(username, password);
    if (result.success) {
      router.push("/dashboard");
    } else {
      setError(result.error || "Login failed");
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-200 dark:from-zinc-900 dark:to-zinc-950">
        <div className="text-zinc-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-zinc-100 via-blue-50 to-indigo-100 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-950 p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/30">
            <Truck className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">VRP Morocco</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Transport & Logistics Optimization</p>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-6 text-center text-xl font-semibold text-zinc-900 dark:text-white">Sign In</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Username
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder-zinc-500"
                placeholder="Enter username"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Password
              </label>
              <div className="relative mt-1">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2.5 pr-10 text-sm text-zinc-900 placeholder-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder-zinc-500"
                  placeholder="Enter password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/50 dark:text-red-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-blue-500/30 transition-all hover:from-blue-600 hover:to-indigo-700 hover:shadow-xl"
            >
              Sign In
            </button>
          </form>

          {/* Demo Credentials */}
          <div className="mt-6 rounded-lg bg-zinc-50 p-4 dark:bg-zinc-800/50">
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Demo Credentials</p>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between rounded-md bg-white p-2 dark:bg-zinc-800">
                <span className="text-zinc-600 dark:text-zinc-300">Admin</span>
                <code className="text-xs text-blue-600 dark:text-blue-400">admin / admin123</code>
              </div>
              <div className="flex items-center justify-between rounded-md bg-white p-2 dark:bg-zinc-800">
                <span className="text-zinc-600 dark:text-zinc-300">Client 1</span>
                <code className="text-xs text-blue-600 dark:text-blue-400">client1 / client123</code>
              </div>
              <div className="flex items-center justify-between rounded-md bg-white p-2 dark:bg-zinc-800">
                <span className="text-zinc-600 dark:text-zinc-300">Client 2</span>
                <code className="text-xs text-blue-600 dark:text-blue-400">client2 / client123</code>
              </div>
              <div className="flex items-center justify-between rounded-md bg-white p-2 dark:bg-zinc-800">
                <span className="text-zinc-600 dark:text-zinc-300">Client 3</span>
                <code className="text-xs text-blue-600 dark:text-blue-400">client3 / client123</code>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

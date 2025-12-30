// Simple auth system with hardcoded users (no real authentication)

export type UserRole = "admin" | "client";

export type User = {
  id: string;
  username: string;
  password: string;
  role: UserRole;
  name: string;
};

// Hardcoded users database
export const USERS: User[] = [
  { id: "admin1", username: "admin", password: "admin123", role: "admin", name: "Admin User" },
  { id: "client1", username: "client1", password: "client123", role: "client", name: "Mohamed Alami" },
  { id: "client2", username: "client2", password: "client123", role: "client", name: "Fatima Benali" },
  { id: "client3", username: "client3", password: "client123", role: "client", name: "Ahmed Tazi" },
];

export type AuthState = {
  isLoggedIn: boolean;
  user: User | null;
};

const AUTH_KEY = "vrp_auth_state";

export function getAuthState(): AuthState {
  if (typeof window === "undefined") return { isLoggedIn: false, user: null };
  try {
    const stored = localStorage.getItem(AUTH_KEY);
    if (stored) {
      return JSON.parse(stored) as AuthState;
    }
  } catch {
    // ignore
  }
  return { isLoggedIn: false, user: null };
}

export function saveAuthState(state: AuthState): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(AUTH_KEY, JSON.stringify(state));
}

export function login(username: string, password: string): { success: boolean; user?: User; error?: string } {
  const user = USERS.find((u) => u.username === username && u.password === password);
  if (user) {
    const state: AuthState = { isLoggedIn: true, user };
    saveAuthState(state);
    return { success: true, user };
  }
  return { success: false, error: "Invalid username or password" };
}

export function logout(): void {
  saveAuthState({ isLoggedIn: false, user: null });
}

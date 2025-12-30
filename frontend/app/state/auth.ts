// Simple auth system with hardcoded users (no real authentication)

export type UserRole = "admin" | "client";

export type User = {
  id: string;
  username: string;
  password: string;
  role: UserRole;
  name: string;
};

// Users database stored in localStorage
const USERS_KEY = "vrp_users";

// Default users
const DEFAULT_USERS: User[] = [
  { id: "admin1", username: "admin", password: "admin123", role: "admin", name: "Admin User" },
  { id: "client1", username: "client1", password: "client123", role: "client", name: "Mohamed Alami" },
  { id: "client2", username: "client2", password: "client123", role: "client", name: "Fatima Benali" },
  { id: "client3", username: "client3", password: "client123", role: "client", name: "Ahmed Tazi" },
];

// Get all users from localStorage or return defaults
export function getUsers(): User[] {
  if (typeof window === "undefined") return DEFAULT_USERS;
  try {
    const stored = localStorage.getItem(USERS_KEY);
    if (stored) {
      return JSON.parse(stored) as User[];
    }
  } catch {
    // ignore
  }
  // Initialize with default users
  saveUsers(DEFAULT_USERS);
  return DEFAULT_USERS;
}

// Save users to localStorage
export function saveUsers(users: User[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// Add a new user
export function addUser(user: Omit<User, "id">): User {
  const users = getUsers();
  const newUser: User = {
    ...user,
    id: `client${Date.now()}`,
  };
  saveUsers([...users, newUser]);
  return newUser;
}

// Delete a user
export function deleteUser(userId: string): void {
  const users = getUsers();
  saveUsers(users.filter((u) => u.id !== userId));
}

// For backward compatibility
export const USERS = DEFAULT_USERS;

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
  const users = getUsers();
  const user = users.find((u) => u.username === username && u.password === password);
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

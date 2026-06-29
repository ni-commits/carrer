import { createContext, useState, useEffect } from "react";
import type { ReactNode } from "react";

export type UserRole = "user" | "admin";

export type User = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
};

export type AccessRequest = {
  name: string;
  email: string;
  status: "pending" | "approved" | "rejected";
  timestamp: string;
};

export type AuthContextType = {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, name: string, role: UserRole, avatar?: string) => Promise<void>;
  logout: () => void;
  refresh: () => void;
  adminUsername: string;
  adminGmail: string;
  verifyAdminCredentials: (username: string, pass: string) => boolean;
  resetAdminPassword: (gmail: string, newPass: string) => boolean;
  accessRequests: AccessRequest[];
  submitAccessRequest: (name: string, email: string) => void;
  approveAccessRequest: (email: string) => void;
  rejectAccessRequest: (email: string) => void;
  checkAccessStatus: (email: string) => "pending" | "approved" | "rejected" | "not_found";
};

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = "career_nexus_auth_user";
const COOKIE_NAME = "kimi_sid";

const ADMIN_USERNAME = "Nishanth Reddy";
const ADMIN_GMAIL = "ramlakman98@gmail.com";
const DEFAULT_ADMIN_PASSWORD = "9347084";
const PASSWORD_STORAGE_KEY = "career_nexus_admin_password";
const REQUESTS_STORAGE_KEY = "career_nexus_access_requests";

const defaultRequests: AccessRequest[] = [
  { name: "John Doe", email: "john@example.com", status: "approved", timestamp: "2026-06-29 10:24:00" },
  { name: "Sarah Connor", email: "sarah@sky.net", status: "pending", timestamp: "2026-06-29 14:12:00" },
  { name: "Bruce Wayne", email: "bruce@gotham.co", status: "pending", timestamp: "2026-06-29 15:30:00" },
  { name: "Peter Parker", email: "peter@dailybugle.com", status: "rejected", timestamp: "2026-06-28 11:05:00" },
];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [adminPassword, setAdminPassword] = useState(() => {
    return localStorage.getItem(PASSWORD_STORAGE_KEY) || DEFAULT_ADMIN_PASSWORD;
  });

  const [accessRequests, setAccessRequests] = useState<AccessRequest[]>(() => {
    const saved = localStorage.getItem(REQUESTS_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return defaultRequests;
      }
    }
    return defaultRequests;
  });

  useEffect(() => {
    localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(accessRequests));
  }, [accessRequests]);

  // Load user state from local storage on mount and set storage sync listener
  useEffect(() => {
    try {
      const savedUserStr = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (savedUserStr) {
        setUser(JSON.parse(savedUserStr));
      }
    } catch (err) {
      console.error("Failed to parse saved auth state:", err);
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    } finally {
      setIsLoading(false);
    }

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === REQUESTS_STORAGE_KEY && e.newValue) {
        try {
          setAccessRequests(JSON.parse(e.newValue));
        } catch {}
      }
      if (e.key === LOCAL_STORAGE_KEY) {
        try {
          setUser(e.newValue ? JSON.parse(e.newValue) : null);
        } catch {}
      }
      if (e.key === PASSWORD_STORAGE_KEY && e.newValue) {
        setAdminPassword(e.newValue);
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  const login = async (email: string, name: string, role: UserRole, avatar?: string) => {
    setIsLoading(true);
    setError(null);
    try {
      // Simulate network latency for a high-fidelity experience
      await new Promise((resolve) => setTimeout(resolve, 600));

      const newUser: User = {
        id: role === "admin" ? 100 : 1, // 100 for admin, 1 for regular user
        name,
        email,
        role,
        avatar: avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(name)}`,
      };

      setUser(newUser);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newUser));

      // Write mock session cookie for Hono backend integrations
      const expiry = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toUTCString();
      document.cookie = `${COOKIE_NAME}=mock_token_${newUser.id}_${role}; path=/; expires=${expiry}; SameSite=Lax`;
    } catch (err: any) {
      setError(err?.message || "Login failed");
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    // Delete session cookie
    document.cookie = `${COOKIE_NAME}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
  };

  const refresh = () => {
    const savedUserStr = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (savedUserStr) {
      setUser(JSON.parse(savedUserStr));
    }
  };

  const verifyAdminCredentials = (username: string, pass: string): boolean => {
    return (
      (username.trim().toLowerCase() === ADMIN_USERNAME.toLowerCase() || 
       username.trim().toLowerCase() === ADMIN_GMAIL.toLowerCase()) && 
      pass === adminPassword
    );
  };

  const resetAdminPassword = (gmail: string, newPass: string): boolean => {
    if (gmail.trim().toLowerCase() === ADMIN_GMAIL.toLowerCase()) {
      setAdminPassword(newPass);
      localStorage.setItem(PASSWORD_STORAGE_KEY, newPass);
      return true;
    }
    return false;
  };

  // Access Requests management
  const submitAccessRequest = (name: string, email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const existingIdx = accessRequests.findIndex(r => r.email === cleanEmail);

    const now = new Date();
    const timestamp = `${now.getFullYear()}-${(now.getMonth()+1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;

    const newRequest: AccessRequest = {
      name: name.trim(),
      email: cleanEmail,
      status: "pending",
      timestamp
    };

    if (existingIdx >= 0) {
      // Overwrite/re-submit existing request to pending status
      setAccessRequests(prev => {
        const updated = [...prev];
        updated[existingIdx] = newRequest;
        return updated;
      });
    } else {
      setAccessRequests(prev => [newRequest, ...prev]);
    }
  };

  const approveAccessRequest = (email: string) => {
    setAccessRequests(prev =>
      prev.map(r => r.email === email.trim().toLowerCase() ? { ...r, status: "approved" as const } : r)
    );
  };

  const rejectAccessRequest = (email: string) => {
    setAccessRequests(prev =>
      prev.map(r => r.email === email.trim().toLowerCase() ? { ...r, status: "rejected" as const } : r)
    );
  };

  const checkAccessStatus = (email: string): "pending" | "approved" | "rejected" | "not_found" => {
    const cleanEmail = email.trim().toLowerCase();
    const req = accessRequests.find(r => r.email === cleanEmail);
    if (!req) return "not_found";
    return req.status;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        error,
        login,
        logout,
        refresh,
        adminUsername: ADMIN_USERNAME,
        adminGmail: ADMIN_GMAIL,
        verifyAdminCredentials,
        resetAdminPassword,
        accessRequests,
        submitAccessRequest,
        approveAccessRequest,
        rejectAccessRequest,
        checkAccessStatus
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

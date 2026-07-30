import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { getCurrentUser, loginUser, registerUser, TOKEN_STORAGE_KEY, type User } from '../api/client';

// This `interface` describes the *shape* of what useAuth() gives back to
// any component that calls it -- both the data (user, token, loading) and
// the functions (login, register, logout), each with a typed signature.
// A component using this can't accidentally call `login(password, email)`
// (wrong argument order) or forget to `await` it -- TypeScript catches both.
interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

// `| undefined` here matters: it forces anyone reading this context to
// handle the case where it's used outside an <AuthProvider> -- see the
// runtime check in useAuth() below. Without it, TypeScript would let you
// treat a missing context as if it were fully populated, and you'd only
// discover the mistake at runtime with a confusing crash.
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY),
  );
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // On first load (and whenever the token changes), check whether a saved
  // token is still valid by asking the backend who it belongs to. This is
  // what makes a page refresh not immediately log you out.
  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    getCurrentUser()
      .then(setUser)
      .catch(() => {
        // Token was rejected (expired, tampered, etc.) -- clear it rather
        // than silently keep sending a token the backend will never accept.
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
      })
      .finally(() => setLoading(false));
  }, [token]);

  async function login(email: string, password: string) {
    const { access_token: accessToken } = await loginUser(email, password);
    localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
    setToken(accessToken);
  }

  async function register(email: string, password: string) {
    await registerUser(email, password);
    // Registering doesn't log you in by itself on the backend -- it just
    // creates the row. So we immediately follow up with a real login to
    // get a token, same as if the user had typed their new credentials
    // into the login form themselves.
    await login(email, password);
  }

  function logout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

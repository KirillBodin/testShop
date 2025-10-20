
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { AuthAPI, ProfileAPI, getToken, setToken } from "./api";
import { useNavigate } from "react-router-dom";
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);     
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    let ignore = false;
    const t = getToken();
    if (!t) {
      setUser(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    ProfileAPI.me()
      .then((u) => { if (!ignore) setUser(u || null); })
      .catch(() => { if (!ignore) { setToken(null); setUser(null); } })
      .finally(() => { if (!ignore) setLoading(false); });

    return () => { ignore = true; };
  }, []);

 
  const normalizeError = (e, fallback) => {
    if (!e) return new Error(fallback);

    if (e instanceof Error && e.message) return e;

    if (typeof e === "object") {
      if (Array.isArray(e.message)) return new Error(e.message.join(", "));
      if (typeof e.message === "string" && e.message.trim()) return new Error(e.message);
      if (e.errors && typeof e.errors === "object") {
        const emailErr = e.errors.email?.[0];
        if (emailErr) {
          if (emailErr.toLowerCase().includes("taken")) return new Error("This email is already registered");
          return new Error(`Email ${emailErr}`);
        }
        const [field, msgs] = Object.entries(e.errors)[0] || [];
        if (field && msgs?.[0]) return new Error(`${field} ${msgs[0]}`);
      }
    }
    return new Error(fallback);
  };


  const login = async (email, password) => {
    try {
      await AuthAPI.login({ email, password });    
      const me = await ProfileAPI.me().catch(() => ({}));
      setUser(me || { email });                    
      return me;
    } catch (err) {
   
      setToken(null);
      setUser(null);
      throw normalizeError(err, "Invalid email or password");
    }
  };


  const register = async ({ email, password, password_confirmation, first_name, last_name }) => {
    try {
      await AuthAPI.register({ email, password, password_confirmation, first_name, last_name });
      const me = await ProfileAPI.me().catch(() => ({}));
      setUser(me || { email, first_name, last_name, role: "user" });
      return me;
    } catch (err) {
      throw normalizeError(err, "Registration failed");
    }
  };

 
  const logout = () => {

    
   
    setToken(null);
    setUser(null);
    

    localStorage.removeItem('jwt');
    localStorage.clear();
    
   

    setTimeout(() => {
    
      window.location.href = window.location.origin + window.location.pathname + "#/auth";
    }, 100);
  };

  


  const value = useMemo(() => ({
    user,
    loading,
    setUser,
    login,
    register,
    logout,
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export default AuthContext;

import { createContext, useContext } from "react";

// The context object and its hook live here, separate from
// AuthProvider, because Vite's Fast Refresh needs component files
// (AuthContext.jsx) to export only components.
export const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

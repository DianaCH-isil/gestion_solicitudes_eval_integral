"use client";

// Integrante 2 - Autenticación y Sesiones JWT
import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { asegurarCsrfToken, getPerfil, login, logout } from "@/src/services/api";


export const AuthContext = createContext({
  usuario: null,
  cargando: false,
  iniciarSesion: async () => {
    throw new Error("El AuthProvider no está configurado en src/app/layout.jsx.");
  },
  cerrarSesion: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function validarSesion() {
      try {
        const data = await getPerfil();
        setUsuario(data.usuario);
        // Hay sesión activa: recuperar el token CSRF si el sessionStorage se
        // perdió (recarga o pestaña nueva) para que los POST/PATCH/DELETE pasen.
        await asegurarCsrfToken().catch(() => null);
      } catch {
        setUsuario(null);
      } finally {
        setCargando(false);
      }
    }
    validarSesion();
  }, []);

  // POST /api/auth/login mediante login() de api.js.
  // Si las credenciales fallan, el error llega a la página de login.
  async function iniciarSesion(correo, password) {
    const data = await login(correo, password);
    setUsuario(data.usuario);
    return data;
  }

  async function cerrarSesion() {
    await logout().catch(() => null);
    setUsuario(null);
    router.replace("/login");
  }

  return (
    <AuthContext.Provider
      value={{ usuario, cargando, iniciarSesion, cerrarSesion }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthContext;

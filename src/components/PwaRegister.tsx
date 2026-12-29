"use client";

import { useEffect } from "react";

// Registra el service worker (/sw.js) para habilitar la instalación como PWA
// y la caché offline de assets. Solo se ejecuta en el navegador y en producción
// (en desarrollo se evita para no interferir con el HMR).
export default function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch((error) => {
        console.error("No se pudo registrar el service worker:", error);
      });
    };

    if (document.readyState === "complete") {
      register();
      return;
    }

    window.addEventListener("load", register);
    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}

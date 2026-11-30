import type { NextConfig } from "next";

// Il sito non carica niente da altri domini: i servizi esterni li chiama il server.
// - 'unsafe-inline' negli script: Next ne scrive in linea in ogni pagina, e il nonce che li
//   distinguerebbe toglierebbe le pagine statiche. Restano fermati gli script da altri domini
//   e le richieste verso altri domini (non però una navigazione).
// - 'wasm-unsafe-eval' e `data:` nelle connessioni: il PDF si impagina nel browser con un modulo
//   WebAssembly che la libreria legge da un indirizzo `data:` (senza, ripiega da sola ma
//   lascia una violazione in console).
const POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self' data:",
  "worker-src 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  // Header di sicurezza su ogni risposta.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Non in sviluppo, dove la ricarica a caldo di Next usa eval, e non nelle anteprime di
          // Vercel, dove fermerebbe la loro barra degli strumenti.
          ...(process.env.NODE_ENV === "production" && process.env.VERCEL_ENV !== "preview"
            ? [{ key: "Content-Security-Policy", value: POLICY }]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;

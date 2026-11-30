import { afterEach, describe, expect, it, vi } from "vitest";

import nextConfig from "./next.config";

async function intestazioni() {
  const [regola] = await nextConfig.headers!();
  return new Map(regola.headers.map(({ key, value }) => [key, value]));
}

async function policy() {
  const testo = (await intestazioni()).get("Content-Security-Policy")!;
  return new Map(testo.split("; ").map((d) => [d.split(" ")[0], d.split(" ").slice(1)]));
}

afterEach(() => vi.unstubAllEnvs());

describe("Content-Security-Policy", () => {
  it("in produzione c'è ed è effettiva", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    const h = await intestazioni();
    expect(h.has("Content-Security-Policy")).toBe(true);
    expect(h.has("Content-Security-Policy-Report-Only")).toBe(false);
    expect(h.get("X-Frame-Options")).toBe("DENY");
  });

  it("in sviluppo non c'è: la ricarica a caldo di Next ha bisogno di eval", async () => {
    vi.stubEnv("NODE_ENV", "development");
    expect((await intestazioni()).has("Content-Security-Policy")).toBe(false);
  });

  it("nelle anteprime di Vercel non c'è: fermerebbe la loro barra degli strumenti", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    const h = await intestazioni();
    expect(h.has("Content-Security-Policy")).toBe(false);
    // Le altre intestazioni restano.
    expect(h.get("X-Frame-Options")).toBe("DENY");
  });

  // L'intera policy e non qualche divieto: allargarla la indebolisce, stringerla può rompere
  // il PDF o gli script di Next. In entrambi i casi va riprovata a mano, quindi va notato.
  it("è esattamente quella provata su tutti i flussi", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    expect(Object.fromEntries(await policy())).toEqual({
      "default-src": ["'self'"],
      "script-src": ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'"],
      "style-src": ["'self'", "'unsafe-inline'"],
      "img-src": ["'self'"],
      "font-src": ["'self'"],
      "connect-src": ["'self'", "data:"],
      "worker-src": ["'none'"],
      "object-src": ["'none'"],
      "frame-src": ["'none'"],
      "frame-ancestors": ["'none'"],
      "base-uri": ["'self'"],
      "form-action": ["'self'"],
    });
  });
});

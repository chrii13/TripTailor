import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";

const { analytics } = vi.hoisted(() => ({ analytics: vi.fn(() => null) }));
vi.mock("@vercel/analytics/next", () => ({ Analytics: analytics }));

import { SiteAnalytics, senzaQuery } from "@/components/site-analytics";

it("a chi conta le visite arriva la pagina, non i dati del viaggio nell'indirizzo", () => {
  const evento = { type: "pageview" as const, url: "https://esempio.it/crea?destination=Roma&p=bambino:6#date" };
  expect(senzaQuery(evento)).toEqual({ type: "pageview", url: "https://esempio.it/crea" });
});

it("il filtro è davvero collegato al contatore", () => {
  render(<SiteAnalytics />);
  expect(analytics).toHaveBeenCalledWith(expect.objectContaining({ beforeSend: senzaQuery }), undefined);
});

import { render, within } from "@testing-library/react";
import { expect, it } from "vitest";

import { SiteFooter } from "@/components/landing/site-footer";

it("l'ancora a cui rimandano i form esiste e contiene il testo sui dati personali", () => {
  render(<SiteFooter />);
  // Dentro l'ancora, non altrove: «Google Gemini» compare anche fra le fonti dei dati.
  const ancora = document.getElementById("dati-personali")!;
  expect(within(ancora).getByRole("heading", { name: "Dati personali" })).toBeInTheDocument();
  expect(ancora).toHaveTextContent("ciò che inserisci va a Google Gemini");
});

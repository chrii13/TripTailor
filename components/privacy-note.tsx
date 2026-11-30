/**
 * L'avviso sotto il bottone d'invio dei due form. L'elenco dei servizi sta nel footer della
 * landing (`#dati-personali`); «già mentre la scrivi» invece sta solo qui: non toglierlo.
 */
export function PrivacyNote({ luogo }: { luogo: "destinazione" | "città di partenza" }) {
  return (
    <p className="mx-auto mt-3 max-w-[46ch] text-center text-xs text-muted-foreground">
      Ciò che inserisci va a Google Gemini; la {luogo}, già mentre la scrivi, a LocationIQ.{" "}
      {/* In un'altra scheda: in questa si perderebbe ciò che è già stato scritto. */}
      <a
        href="/#dati-personali"
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-4"
      >
        Altro sui dati personali
        <span className="sr-only"> (si apre in una nuova scheda)</span>
      </a>
    </p>
  );
}

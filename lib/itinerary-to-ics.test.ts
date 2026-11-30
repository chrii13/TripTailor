import { describe, it, expect } from "vitest";
import { buildItineraryIcs } from "./itinerary-to-ics";
import type { TripFormValues } from "./schema";
import type { Activity, ItineraryResponse } from "./itinerary-schema";

const tripData: TripFormValues = {
  destination: "Kyoto",
  dateRange: { from: new Date("2026-09-01"), to: new Date("2026-09-02") },
  participants: [{ type: "adulto", age: 34 }],
  budget: 2000,
  styleNotes: "",
};

function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    title: "Visita al tempio Kinkaku-ji",
    description: "Il celebre padiglione d'oro immerso nel giardino giapponese",
    estimatedCost: "500¥",
    suggestedTime: "09:00–11:00",
    details: {
      about: "Uno dei templi più fotografati del Giappone",
      gettingThere: "Autobus 101 o 205 dalla stazione di Kyoto",
      tips: "Arriva presto per evitare la folla",
    },
    ...overrides,
  };
}

const itinerary: ItineraryResponse = {
  days: [
    {
      date: "2026-09-01",
      mattina: [makeActivity()],
      pomeriggio: [makeActivity({ title: "Passeggiata nel bosco di bambù di Arashiyama", suggestedTime: "14:00–15:30" })],
      sera: [makeActivity({ title: "Cena nel quartiere di Gion", suggestedTime: "19:00–21:00" })],
    },
    {
      date: "2026-09-02",
      mattina: [makeActivity({ title: "Castello di Nijo", suggestedTime: "09:30–11:00" })],
      pomeriggio: [],
      sera: [],
    },
  ],
};

// L'ics generato applica il line-folding RFC 5545 (spezza le righe lunghe con
// "\r\n "); per confrontare sottostringhe di descrizioni lunghe, prima si "srotola".
function unfold(ics: string): string {
  return ics.replace(/\r\n[ \t]/g, "");
}

describe("buildItineraryIcs", () => {
  it("produce una stringa iCalendar valida che inizia con BEGIN:VCALENDAR", () => {
    const result = buildItineraryIcs(tripData, itinerary);
    expect(result.length).toBeGreaterThan(0);
    expect(result).toContain("BEGIN:VCALENDAR");
  });

  it("crea un VEVENT per ogni attività, su tutti i giorni e le fasce orarie", () => {
    const result = buildItineraryIcs(tripData, itinerary);
    const eventCount = result.split("BEGIN:VEVENT").length - 1;
    expect(eventCount).toBe(4);
  });

  it("include il titolo di un'attività nota nel campo SUMMARY", () => {
    const result = buildItineraryIcs(tripData, itinerary);
    expect(result).toContain("SUMMARY:Visita al tempio Kinkaku-ji");
  });

  it("include costo, indicazioni e consigli nella descrizione dell'evento", () => {
    const result = unfold(buildItineraryIcs(tripData, itinerary));
    expect(result).toContain("Costo: 500¥");
    expect(result).toContain("Autobus 101 o 205 dalla stazione di Kyoto");
    expect(result).toContain("Arriva presto per evitare la folla");
  });

  it("accetta anche il trattino ASCII e gli spazi attorno nel suggestedTime", () => {
    const withPlainHyphen: ItineraryResponse = {
      days: [
        {
          date: "2026-09-01",
          mattina: [makeActivity({ suggestedTime: "10:00-12:30" })],
          pomeriggio: [makeActivity({ title: "Museo", suggestedTime: "14:00 – 15:30" })],
          sera: [],
        },
      ],
    };
    const result = buildItineraryIcs(tripData, withPlainHyphen);
    expect(result).toContain("DTSTART:20260901T100000\r\n");
    expect(result).toContain("DTEND:20260901T123000\r\n");
    expect(result).toContain("DTSTART:20260901T140000\r\n");
    expect(result).toContain("DTEND:20260901T153000\r\n");
  });

  it("spezza correttamente anche l'em dash e gli spazi in eccesso", () => {
    const withEmDash: ItineraryResponse = {
      days: [
        {
          date: "2026-09-01",
          mattina: [makeActivity({ suggestedTime: "09:00—11:00" })],
          pomeriggio: [makeActivity({ title: "Museo", suggestedTime: " 14:00 — 15:30 " })],
          sera: [],
        },
      ],
    };
    const result = buildItineraryIcs(tripData, withEmDash);
    expect(result).toContain("DTSTART:20260901T090000\r\n");
    expect(result).toContain("DTEND:20260901T110000\r\n");
    expect(result).toContain("DTSTART:20260901T140000\r\n");
    expect(result).toContain("DTEND:20260901T153000\r\n");
  });

  it.each([
    // Il 31 e non un giorno qualunque: la libreria rifiuta il giorno 32, mentre un 31 di troppo
    // lo corregge da sola e il test passerebbe anche senza il cambio di data.
    ["23:00–01:00", "20261231T230000", "20270101T010000"],
    // La mezzanotte esatta è già il giorno dopo, e l'ora può essere scritta senza zero.
    ["22:00–00:00", "20261231T220000", "20270101T000000"],
    ["22:00–1:30", "20261231T220000", "20270101T013000"],
    // Il confronto è sui numeri: come testo "9:30" verrebbe dopo "11:00".
    ["9:30–11:00", "20261231T093000", "20261231T110000"],
  ])("un'attività %s finisce dopo essere cominciata, anche oltre la mezzanotte", (orario, inizio, fine) => {
    const result = buildItineraryIcs(tripData, {
      days: [{ date: "2026-12-31", mattina: [], pomeriggio: [], sera: [makeActivity({ suggestedTime: orario })] }],
    });
    expect(result).toContain(`DTSTART:${inizio}\r\n`);
    expect(result).toContain(`DTEND:${fine}\r\n`);
  });

  // "Sera" del 31 dicembre alle 00:30 è la notte che segue, cioè già il 1° gennaio.
  it.each([
    ["sera", "00:30–02:00", "20270101T003000", "20270101T020000"],
    ["sera", "4:59–06:00", "20270101T045900", "20270101T060000"],
    // Alle 05:00 non è più la notte prima: un orario così in fascia serale resta com'è scritto.
    ["sera", "05:00–06:00", "20261231T050000", "20261231T060000"],
    // Solo la sera: una partenza all'alba è la mattina del giorno scritto.
    ["mattina", "04:30–06:00", "20261231T043000", "20261231T060000"],
  ])("un'attività in fascia %s alle %s cade nel giorno giusto", (fascia, orario, inizio, fine) => {
    const result = buildItineraryIcs(tripData, {
      days: [
        {
          date: "2026-12-31",
          mattina: [],
          pomeriggio: [],
          sera: [],
          [fascia]: [makeActivity({ suggestedTime: orario })],
        },
      ],
    });
    expect(result).toContain(`DTSTART:${inizio}\r\n`);
    expect(result).toContain(`DTEND:${fine}\r\n`);
  });

  it("usa l'orario locale in forma \"floating\" (nessuna conversione UTC, nessun suffisso Z)", () => {
    const result = buildItineraryIcs(tripData, itinerary);
    // La prima attività ha suggestedTime "09:00–11:00" il 2026-09-01: deve comparire
    // esattamente come 090000/110000 senza suffisso "Z" (che indicherebbe una conversione UTC).
    expect(result).toContain("DTSTART:20260901T090000\r\n");
    expect(result).toContain("DTEND:20260901T110000\r\n");
  });
});

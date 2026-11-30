import { createEvents, type DateArray, type EventAttributes } from "ics";
import type { TripFormValues } from "@/lib/schema";
import type { Activity, ItineraryResponse } from "@/lib/itinerary-schema";

const SLOTS = ["mattina", "pomeriggio", "sera"] as const;

// Una "sera" che comincia prima di quest'ora è la notte che segue il giorno a cui appartiene.
const FINE_NOTTE_MINUTI = 5 * 60;

function toMinutes(time: string): number {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

function toDateArray(date: string, time: string, daysLater: number): DateArray {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  // Passa da Date per i cambi di mese e d'anno: "32 dicembre" lo rifiuterebbe la libreria.
  const d = new Date(year, month - 1, day + daysLater);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate(), hour, minute];
}

function buildDescription(activity: Activity): string {
  return [
    activity.description,
    `Costo: ${activity.estimatedCost}`,
    `Come arrivare: ${activity.details.gettingThere}`,
    `Consigli: ${activity.details.tips}`,
  ].join("\n");
}

export function buildItineraryIcs(tripData: TripFormValues, itinerary: ItineraryResponse): string {
  const events: EventAttributes[] = [];

  for (const day of itinerary.days) {
    for (const slot of SLOTS) {
      for (const activity of day[slot]) {
        // Stesse varianti che accetta lo schema: i tre trattini (ASCII, en dash, em dash),
        // con o senza spazi attorno o ai bordi della stringa.
        const [startTime, endTime] = activity.suggestedTime.trim().split(/\s*[-–—]\s*/);

        const startDay = slot === "sera" && toMinutes(startTime) < FINE_NOTTE_MINUTI ? 1 : 0;
        // "23:00–01:00" finisce il giorno dopo, non ventidue ore prima di cominciare.
        const endDay = startDay + (toMinutes(endTime) < toMinutes(startTime) ? 1 : 0);

        events.push({
          start: toDateArray(day.date, startTime, startDay),
          end: toDateArray(day.date, endTime, endDay),
          // ics's default `startOutputType` is "utc", which converts the local wall-clock
          // times above using the current machine's timezone offset (adding a "Z" suffix).
          // We want floating local time instead (RFC 5545 form #1) so the event always
          // shows 09:00 regardless of which timezone the .ics file is opened in.
          startOutputType: "local",
          endOutputType: "local",
          title: activity.title,
          description: buildDescription(activity),
        });
      }
    }
  }

  const { error, value } = createEvents(events);

  if (error) {
    throw error;
  }

  return value ?? "";
}

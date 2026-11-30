"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/**
 * I collegamenti verso /crea portano nell'indirizzo destinazione, date, budget ed età dei
 * viaggiatori (`lib/crea-query-params.ts`): a chi conta le visite basta la pagina.
 */
export function senzaQuery(event: BeforeSendEvent): BeforeSendEvent {
  return { ...event, url: event.url.split(/[?#]/)[0] };
}

export function SiteAnalytics() {
  return <Analytics beforeSend={senzaQuery} />;
}

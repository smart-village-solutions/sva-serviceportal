// Nur für bereits freigegebene Antragslinks. Die Vorschau verwendet lokale Pfade.
export function applicationTarget(url: string, en: boolean) {
  if (url.startsWith("/")) return en ? "Example online service" : "Beispiel für einen Onlinedienst";
  return `${en ? "External service" : "Externer Dienst"} · ${new URL(url).hostname}`;
}

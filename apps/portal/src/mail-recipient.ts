/** Lokalen Teil und Domain getrennt kodieren, damit das @ im mailto-Link erhalten bleibt. */
export function mailRecipient(email: string) {
  return email.split("@").map(encodeURIComponent).join("@");
}

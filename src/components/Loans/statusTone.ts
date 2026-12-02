export type Tone = "ok" | "warn" | "bad" | "neutral";

export function loanStatusTone(s: string): Tone {
  if (s === "Cerrado") return "ok";
  if (s === "Mal") return "bad";
  return "neutral";
}

export function deviceStatusTone(s: string): Tone {
  if (s === "Disponible") return "ok";
  if (s === "Prestado") return "warn";
  return "neutral";
}

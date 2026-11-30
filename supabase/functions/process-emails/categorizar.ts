// Mantener sincronizado con src/Funcionalidades/Tickets/utils/categorizarTickets.ts
export const tiendasPrefix: string[] = [
  "broken",
  "pilatos",
  "chopper",
  "mfg",
  "kipling",
  "diesel",
  "superdry",
  "new balance",
  "replay",
  "smart sale",
];

export type Origen = "Administrativo" | "Tienda";

const normalizar = (s?: string | null) =>
  (s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // quita tildes
    .trim()
    .toLowerCase();

const esTienda = (valor?: string | null) => {
  const texto = normalizar(valor);
  return !!texto && tiendasPrefix.some((p) => texto.startsWith(p));
};

/**
 * Determina el origen del ticket a partir del nombre del solicitante.
 * Si el nombre no coincide, intenta con la parte local del correo
 * (p. ej. "pilatos.andino@..."), ya que algunos buzones de tienda
 * no tienen nombre para mostrar.
 */
export function origenDe(nombre?: string | null, correo?: string | null): Origen {
  if (esTienda(nombre)) return "Tienda";

  const localPart = (correo ?? "").split("@")[0]?.replace(/[._-]+/g, " ");
  return esTienda(localPart) ? "Tienda" : "Administrativo";
}

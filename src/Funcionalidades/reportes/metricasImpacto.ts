import * as XLSX from "xlsx";
import type { DateRange } from "../../Models/Filtros";
import type { Ticket } from "../../Models/Tickets";
import { parseDateFlex, toISODateTimeFlex } from "../../utils/Date";
import { norm } from "../../utils/Commons";

/** Palabras clave (sin tildes) buscadas en Categoría / Subcategoría / Artículo. */
export const KEYWORDS_CONTRASENA = ["contrasena", "password", "clave", "desbloqueo"];

/** Tickets de internet: Categoría "Conectividad" y Subcategoría "Internet" (sin importar tildes ni mayúsculas). */
const esInternet = (t: Ticket) => norm(t.Categoria) === "conectividad" && norm(t.SubCategoria) === "internet";

export type MesConteo = { mes: string; tickets: number; contrasena: number };
export type TiendaInternet = { tienda: string; tickets: number; horas: number; horasMes: number };
export type CanalConteo = { canal: string; total: number; promedioMes: number };

export type MetricasImpacto = {
  range: DateRange;
  nMeses: number;
  totalTickets: number;
  totalContrasena: number;
  porMes: MesConteo[];
  internetPorTienda: TiendaInternet[];
  porCanal: CanalConteo[];
  ticketsInternet: Ticket[];
  categoriasContrasena: string[];
  categoriasInternet: string[];
};

const textoCategoria = (t: Ticket) => norm(`${t.Categoria ?? ""} ${t.SubCategoria ?? ""} ${t.Articulo ?? ""}`);
const coincide = (t: Ticket, kws: string[]) => {
  const txt = textoCategoria(t);
  return kws.some((k) => txt.includes(k));
};

const mesDe = (v?: string | Date | null) => {
  const d = parseDateFlex(v ?? null);
  return d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` : null;
};

/** Lista de meses 'YYYY-MM' entre dos fechas YYYY-MM-DD (inclusive). */
export const mesesDelRango = (range: DateRange): string[] => {
  if (!range.from || !range.to) return [];
  const [fy, fm] = range.from.split("-").map(Number);
  const [ty, tm] = range.to.split("-").map(Number);
  const out: string[] = [];
  let y = fy, m = fm;
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    m++;
    if (m > 12) { m = 1; y++; }
  }
  return out;
};

/** Horas entre apertura y cierre real (si sigue abierto, hasta ahora). */
export const horasCaida = (t: Ticket): number => {
  const ini = parseDateFlex(t.FechaApertura ?? null);
  if (!ini) return 0;
  const fin = parseDateFlex(t.FechaCierreReal ?? null) ?? new Date();
  const h = (fin.getTime() - ini.getTime()) / 3_600_000;
  return h > 0 ? h : 0;
};

const tiendaDe = (t: Ticket) => (t.Solicitante || t.CorreoSolicitante || "(En blanco)").trim();

const categoriasDe = (list: Ticket[]) =>
  Array.from(new Set(list.map((t) => [t.Categoria, t.SubCategoria, t.Articulo].filter(Boolean).join(" › ")))).sort();

export function calcularMetricas(tickets: Ticket[], range: DateRange): MetricasImpacto {
  const meses = mesesDelRango(range);
  const nMeses = Math.max(1, meses.length);

  const contrasena = tickets.filter((t) => coincide(t, KEYWORDS_CONTRASENA));
  const internet = tickets.filter(esInternet);

  const porMesMap = new Map<string, MesConteo>(meses.map((mes) => [mes, { mes, tickets: 0, contrasena: 0 }]));
  for (const t of tickets) {
    const row = porMesMap.get(mesDe(t.FechaApertura) ?? "");
    if (row) row.tickets++;
  }
  for (const t of contrasena) {
    const row = porMesMap.get(mesDe(t.FechaApertura) ?? "");
    if (row) row.contrasena++;
  }

  const tiendas = new Map<string, { tickets: number; horas: number }>();
  for (const t of internet) {
    const acc = tiendas.get(tiendaDe(t)) ?? { tickets: 0, horas: 0 };
    acc.tickets++;
    acc.horas += horasCaida(t);
    tiendas.set(tiendaDe(t), acc);
  }

  const canales = new Map<string, number>();
  for (const t of tickets) {
    const canal = (t.Fuente || "(En blanco)").trim();
    canales.set(canal, (canales.get(canal) ?? 0) + 1);
  }

  return {
    range,
    nMeses,
    totalTickets: tickets.length,
    totalContrasena: contrasena.length,
    porMes: Array.from(porMesMap.values()),
    internetPorTienda: Array.from(tiendas, ([tienda, v]) => ({ tienda, tickets: v.tickets, horas: v.horas, horasMes: v.horas / nMeses }))
      .sort((a, b) => b.horas - a.horas),
    porCanal: Array.from(canales, ([canal, total]) => ({ canal, total, promedioMes: total / nMeses }))
      .sort((a, b) => b.total - a.total),
    ticketsInternet: internet,
    categoriasContrasena: categoriasDe(contrasena),
    categoriasInternet: categoriasDe(internet),
  };
}

/* ======================= Exportación a Excel ======================= */

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Hoja desde una matriz (fila 0 = encabezados); `formulas` = { "E2": "C2*D2" }. */
function hoja(rows: (string | number | null)[][], formulas: Record<string, string> = {}, anchos?: number[]) {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  for (const [addr, f] of Object.entries(formulas)) ws[addr] = { t: "n", f };
  if (anchos) ws["!cols"] = anchos.map((wch) => ({ wch }));
  return ws;
}

export function exportarMetricasExcel(m: MetricasImpacto) {
  const wb = XLSX.utils.book_new();
  const horasCaidasMes = m.internetPorTienda.reduce((s, t) => s + t.horasMes, 0);
  const solicitudesMes = m.porCanal.reduce((s, c) => s + c.promedioMes, 0);

  /* --- Hoja Resumen: solo Veces al mes --- */
  const resumenRows: (string | number | null)[][] = [
    ["Concepto", "Veces al mes", "Unidad", "Detalle"],
    ["Tickets al mes", r2(m.totalTickets / m.nMeses), "tickets", "Hoja Tickets por mes"],
    ["Tickets de contraseña al mes", r2(m.totalContrasena / m.nMeses), "tickets", "Hoja Tickets por mes"],
    ["Horas sin internet al mes (todas las tiendas)", r2(horasCaidasMes), "horas caídas", "Hoja Internet (por tienda)"],
    ["Solicitudes al mes (todos los canales)", r2(solicitudesMes), "solicitudes", "Hoja Canales (por canal)"],
    [],
    ["Rango", `${m.range.from} a ${m.range.to}`],
    ["Meses del rango", m.nMeses],
  ];

  /* --- Hoja Internet: horas caídas por tienda --- */
  const internetRows: (string | number | null)[][] = [
    ["Tienda", "Tickets de internet", "Horas caídas en el rango", "Horas caídas al mes"],
    ...m.internetPorTienda.map((t) => [t.tienda, t.tickets, r2(t.horas), r2(t.horasMes)]),
  ];

  /* --- Hoja Canales: solicitudes por canal --- */
  const canalRows: (string | number | null)[][] = [
    ["Canal", "Solicitudes en el rango", "Solicitudes al mes"],
    ...m.porCanal.map((c) => [c.canal, c.total, r2(c.promedioMes)]),
  ];

  XLSX.utils.book_append_sheet(wb, hoja(resumenRows, {}, [44, 14, 14, 28]), "Resumen");
  XLSX.utils.book_append_sheet(wb, hoja([
    ["Mes", "Tickets", "Tickets de contraseña"],
    ...m.porMes.map((p) => [p.mes, p.tickets, p.contrasena]),
  ], {}, [10, 10, 22]), "Tickets por mes");
  XLSX.utils.book_append_sheet(wb, hoja(internetRows, {}, [34, 18, 22, 20]), "Internet");
  XLSX.utils.book_append_sheet(wb, hoja(canalRows, {}, [20, 22, 18]), "Canales");
  XLSX.utils.book_append_sheet(wb, hoja([
    ["ID", "Tienda", "Asunto", "Categoría", "Subcategoría", "Artículo", "Estado", "Apertura", "Cierre", "Horas caídas"],
    ...m.ticketsInternet.map((t) => [
      t.ID ?? "", tiendaDe(t), t.AsuntoTicket ?? "", t.Categoria ?? "", t.SubCategoria ?? "", t.Articulo ?? "", t.Estadodesolicitud ?? "",
      toISODateTimeFlex(t.FechaApertura) || "", toISODateTimeFlex(t.FechaCierreReal ?? null) || "(abierto)", r2(horasCaida(t)),
    ]),
  ], {}, [8, 30, 40, 18, 18, 18, 16, 18, 18, 12]), "Detalle internet");
  XLSX.utils.book_append_sheet(wb, hoja([
    ["Grupo", "Categoría › Subcategoría › Artículo"],
    ...m.categoriasContrasena.map((c) => ["Contraseña", c]),
    ...m.categoriasInternet.map((c) => ["Internet", c]),
  ], {}, [14, 70]), "Categorías incluidas");

  XLSX.writeFile(wb, `MetricasImpacto_${m.range.from}_${m.range.to}.xlsx`);
}

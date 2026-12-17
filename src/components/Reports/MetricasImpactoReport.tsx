import * as React from "react";
import type { DateRange } from "../../Models/Filtros";
import { useRepositories } from "../../repositories/repositoriesContext";
import { calcularMetricas, exportarMetricasExcel, type MetricasImpacto } from "../../Funcionalidades/reportes/metricasImpacto";

type ExportState = "idle" | "loading" | "success" | "error";

const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const mesesAtras = (n: number): DateRange => {
  const hoy = new Date();
  return { from: isoDate(new Date(hoy.getFullYear(), hoy.getMonth() - (n - 1), 1)), to: isoDate(hoy) };
};

const ATAJOS: { label: string; build: () => DateRange }[] = [
  { label: "Mes actual", build: () => mesesAtras(1) },
  { label: "Mes anterior", build: () => { const n = new Date(); return { from: isoDate(new Date(n.getFullYear(), n.getMonth() - 1, 1)), to: isoDate(new Date(n.getFullYear(), n.getMonth(), 0)) }; } },
  { label: "Últimos 3 meses", build: () => mesesAtras(3) },
  { label: "Últimos 6 meses", build: () => mesesAtras(6) },
  { label: "Últimos 12 meses", build: () => mesesAtras(12) },
  { label: "Este año", build: () => ({ from: `${new Date().getFullYear()}-01-01`, to: isoDate(new Date()) }) },
  { label: "Año anterior", build: () => { const y = new Date().getFullYear() - 1; return { from: `${y}-01-01`, to: `${y}-12-31` }; } },
];

const fmt = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 1 });

export default function MetricasImpactoReport() {
  const { tickets } = useRepositories();
  const [range, setRange] = React.useState<DateRange>(() => mesesAtras(12));
  const [state, setState] = React.useState<ExportState>("idle");
  const [message, setMessage] = React.useState("Elija el rango de fechas y genere el Excel.");
  const [resultado, setResultado] = React.useState<MetricasImpacto | null>(null);

  const invalido = !range.from || !range.to || range.from > range.to;

  const handleExport = React.useCallback(async () => {
    setState("loading");
    setMessage(`Leyendo tickets del ${range.from} al ${range.to}...`);
    try {
      const res = await tickets!.loadTickets({ range });
      if (!res.status) throw new Error(res.message ?? "No fue posible leer los tickets.");
      const m = calcularMetricas(res.data ?? [], range);
      exportarMetricasExcel(m);
      setResultado(m);
      setState("success");
      setMessage(`Excel generado con ${m.totalTickets.toLocaleString("es-CO")} tickets (${m.nMeses} ${m.nMeses === 1 ? "mes" : "meses"}).`);
    } catch (error: any) {
      setState("error");
      setResultado(null);
      setMessage(error?.message ?? "No fue posible generar el reporte de métricas.");
    }
  }, [tickets, range]);

  return (
    <>
      <div className="reports-card">
        <p className="reports-eyebrow">Reportes</p>
        <h2>Métricas de impacto</h2>
        <p className="reports-copy">
          Calcula <strong>Veces al mes</strong> para cada concepto: tickets al mes, tickets de contraseña al mes, horas sin internet
          por tienda y solicitudes al mes por canal.
        </p>

        <div className="reports-periods">
          <label className="reports-period">
            <span className="reports-period__label">Rango rápido</span>
            <select className="reports-input" value="" onChange={(e) => { const a = ATAJOS[Number(e.target.value)]; if (a) setRange(a.build()); }}>
              <option value="" disabled>Elegir…</option>
              {ATAJOS.map((a, i) => <option key={a.label} value={i}>{a.label}</option>)}
            </select>
          </label>
          <label className="reports-period">
            <span className="reports-period__label">Desde</span>
            <input className="reports-input" type="date" value={range.from} max={range.to || undefined}
              onChange={(e) => setRange((p) => ({ ...p, from: e.target.value }))} />
          </label>
          <label className="reports-period">
            <span className="reports-period__label">Hasta</span>
            <input className="reports-input" type="date" value={range.to} min={range.from || undefined}
              onChange={(e) => setRange((p) => ({ ...p, to: e.target.value }))} />
          </label>
        </div>

        <button type="button" className="btn btn-primary reports-button" onClick={handleExport} disabled={state === "loading" || invalido}>
          {state === "loading" ? "Generando Excel..." : "Generar Excel"}
        </button>

        <p className={`reports-status reports-status--${invalido ? "error" : state}`}>
          {invalido ? 'La fecha "Desde" debe ser anterior o igual a "Hasta".' : message}
        </p>
      </div>

      {resultado && (
        <div className="reports-card">
          <h3>Resumen exportado</h3>
          <div className="reports-tableWrap">
            <table className="reports-table">
              <thead>
                <tr><th>Concepto</th><th>Veces al mes</th></tr>
              </thead>
              <tbody>
                <tr><td>Tickets al mes</td><td>{fmt(resultado.totalTickets / resultado.nMeses)}</td></tr>
                <tr><td>Tickets de contraseña al mes</td><td>{fmt(resultado.totalContrasena / resultado.nMeses)}</td></tr>
                <tr><td>Horas sin internet ({resultado.internetPorTienda.length} tiendas)</td><td>{fmt(resultado.internetPorTienda.reduce((s, t) => s + t.horasMes, 0))} h</td></tr>
                <tr><td>Solicitudes al mes ({resultado.porCanal.length} canales)</td><td>{fmt(resultado.porCanal.reduce((s, c) => s + c.promedioMes, 0))}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

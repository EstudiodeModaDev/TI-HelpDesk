import React from "react";
import { useDetallado } from "../../../Funcionalidades/dashboard/DashboardDetallado";
import "./DashboardDetallado.css";
import type { Fuente, ResolutorAgg, TopCategoria } from "../../../Models/Dashboard";
import { useRepositories } from "../../../repositories/repositoriesContext";

/* ===== utilidades de presentación (no cambian datos) ===== */
const fmtNum = (n: number) => (n ?? 0).toLocaleString("es-CO");

const fmtPct = (v: number, decimals = 1) =>
  `${(Number.isFinite(v) ? v * 100 : 0).toLocaleString("es-CO", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;

const ratio = (part: number, total: number) => (total > 0 ? part / total : 0);

function initials(nombre: string) {
  const parts = (nombre ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return ((parts[0][0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

// El hook ya calcula at / vencidos / enCurso por resolutor,
// aunque el tipo ResolutorAgg no los declare.
type ResolutorDetalle = ResolutorAgg & { at?: number; vencidos?: number; enCurso?: number };

type ConteoMes = { mes: string; total: number };

const COLORS: Record<string, string> = {
  Aplicativo: "#2874c9",
  Correo: "#f97316",
  Disponibilidad: "#14b8a6",
  "En persona": "#eab308",
  Llamada: "#ec4899",
  Teams: "#16a34a",
  WhatsApp: "#4f46e5",
};
const fallbackColor = "#94a3b8";

export default function DashboardDetallado() {
  const { tickets } = useRepositories();

  const {
    totalCasos,
    totalEnCurso,
    totalFinalizados,
    totalFueraTiempo,
    porcentajeCumplimiento,
    topCategorias,
    range,
    resolutores,
    Fuentes,
    loading,
    conteoPorMes,
    topSolicitante,
    obtenerTotal,
    setRange,
    obtenerFuentes,
  } = useDetallado(tickets!);

  React.useEffect(() => {
    if (!range.from || !range.to) return;
    obtenerTotal();
  }, [range.from, range.to, obtenerTotal]);

  React.useEffect(() => {
    obtenerFuentes();
  }, [obtenerFuentes]);

  if (loading) {
    return (
      <section className="dash-detallado">
        <div className="det-loading" role="status" aria-live="polite">
          Cargando…
        </div>
      </section>
    );
  }

  return (
    <section className="dash-detallado">
      {/* ===== Filtros ===== */}
      <div className="det-card det-filters">
        <label className="det-date">
          <span className="det-date__lbl">Desde</span>
          <input
            type="date"
            value={range?.from ?? ""}
            onChange={(e) => setRange((prev: typeof range) => ({ ...prev, from: e.target.value }))}
          />
        </label>
        <span className="det-filters__sep">hasta</span>
        <label className="det-date">
          <span className="det-date__lbl">Hasta</span>
          <input
            type="date"
            value={range?.to ?? ""}
            onChange={(e) => setRange((prev: typeof range) => ({ ...prev, to: e.target.value }))}
          />
        </label>
      </div>

      {/* ===== KPIs ===== */}
      <div className="det-kpis">
        <Kpi
          label="Total casos registrados"
          value={fmtNum(totalCasos)}
          suffix="solicitudes"
          foot="En el periodo seleccionado"
        />
        <Kpi
          label="Casos resueltos a tiempo"
          value={fmtNum(totalFinalizados)}
          pct={fmtPct(ratio(totalFinalizados, totalCasos))}
          tone="ok"
          foot="Cumplimiento ANS"
        />
        <Kpi
          label="Casos fuera de ANS (vencidos)"
          value={fmtNum(totalFueraTiempo)}
          pct={fmtPct(ratio(totalFueraTiempo, totalCasos))}
          tone="late"
          foot="Requieren seguimiento"
        />
        <Kpi
          label="Casos en curso"
          value={fmtNum(totalEnCurso)}
          pct={fmtPct(ratio(totalEnCurso, totalCasos))}
          tone="prog"
          foot="En atención actualmente"
        />
      </div>

      {/* ===== Evolución mensual ===== */}
      <section className="det-card det-monthly">
        <EvolucionMensual data={conteoPorMes} />
      </section>

      {/* ===== Cumplimiento global ===== */}
      <section className="det-card det-ans">
        <header className="det-head">
          <h4 className="det-title">Cumplimiento Global ANS</h4>
        </header>

        <Gauge value={porcentajeCumplimiento} />
        <div className="det-ans__value">{fmtPct(porcentajeCumplimiento)}</div>
        <div className="det-ans__caption">
          {fmtNum(totalFinalizados)} de {fmtNum(totalCasos)} casos
        </div>

        <div className="det-ans__legend">
          <div>
            <span className="det-dot is-ok" /> Dentro de ANS
            <strong>
              {fmtNum(totalFinalizados)} ({fmtPct(ratio(totalFinalizados, totalCasos))})
            </strong>
          </div>
          <div>
            <span className="det-dot is-late" /> Fuera de ANS
            <strong>
              {fmtNum(totalFueraTiempo)} ({fmtPct(ratio(totalFueraTiempo, totalCasos))})
            </strong>
          </div>
        </div>
      </section>

      {/* ===== Fuentes ===== */}
      <section className="det-card det-fuentes">
        <FuentesSolicitud data={Fuentes} />
      </section>

      {/* ===== Top 5 categorías ===== */}
      <section className="det-card det-cats">
        <header className="det-head">
          <div>
            <h4 className="det-title">Top 5 Categorías más incidentes</h4>
            <p className="det-sub">Mayor demanda de soporte técnico</p>
          </div>
        </header>
        <TablaTop data={topCategorias} total={totalCasos} colLabel="Categoría" />
      </section>

      {/* ===== Top 5 solicitantes ===== */}
      <section className="det-card det-solic">
        <header className="det-head">
          <div>
            <h4 className="det-title">Top 5 Solicitantes</h4>
            <p className="det-sub">Usuarios con más casos abiertos</p>
          </div>
        </header>
        <TablaTop data={topSolicitante} total={totalCasos} colLabel="Solicitante" />
      </section>

      {/* ===== Resolutores ===== */}
      <section className="det-card det-res">
        <TablaResolutores data={resolutores as ResolutorDetalle[]} />
      </section>
    </section>
  );
}

/* ====== Componentes de presentación ====== */

function Kpi({
  label,
  value,
  suffix,
  pct,
  tone,
  foot,
}: {
  label: string;
  value: string;
  suffix?: string;
  pct?: string;
  tone?: "ok" | "late" | "prog";
  foot?: string;
}) {
  return (
    <div className={`det-card det-kpi ${tone ? `is-${tone}` : ""}`}>
      <div className="det-kpi__label">{label}</div>
      <div className="det-kpi__row">
        <span className="det-kpi__value">{value}</span>
        {suffix && <span className="det-kpi__suffix">{suffix}</span>}
        {pct && <span className="det-kpi__pct">{pct}</span>}
      </div>
      {foot && <div className="det-kpi__foot">{foot}</div>}
    </div>
  );
}

function Gauge({ value }: { value: number }) {
  const v = Math.max(0, Math.min(1, value || 0));
  const size = 200;
  const stroke = 18;
  const R = (size - stroke) / 2;
  const C = Math.PI * R;
  const d = `M ${stroke / 2} ${size / 2} A ${R} ${R} 0 0 1 ${size - stroke / 2} ${size / 2}`;
  return (
    <svg
      className="det-gauge"
      viewBox={`0 0 ${size} ${size / 2 + 2}`}
      role="img"
      aria-label={`Cumplimiento ${fmtPct(v)}`}
    >
      <path className="det-gauge__track" d={d} strokeWidth={stroke} fill="none" strokeLinecap="round" />
      <path
        className="det-gauge__fill"
        d={d}
        strokeWidth={stroke}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={C}
        strokeDashoffset={C * (1 - v)}
      />
    </svg>
  );
}

function EvolucionMensual({ data }: { data: ConteoMes[] }) {
  const items = data ?? [];
  const max = Math.max(...items.map((d) => d.total), 1);
  const promedio = items.length ? items.reduce((s, d) => s + d.total, 0) / items.length : 0;
  const top = max * 1.15; // margen superior para la etiqueta del valor

  const monthShort = (yyyyMM: string) => {
    const [y, m] = yyyyMM.split("-");
    const dt = new Date(Number(y), Number(m) - 1, 1);
    const mm = dt.toLocaleDateString("es-CO", { month: "short" }).replace(/\.$/, "");
    return `${mm.charAt(0).toUpperCase()}${mm.slice(1)} ${String(y).slice(2)}`;
  };

  return (
    <>
      <header className="det-head">
        <div>
          <h4 className="det-title">Evolución mensual de casos</h4>
          <p className="det-sub">Últimos {items.length} meses</p>
        </div>
        <div className="det-chip">
          Promedio: <strong>{fmtNum(Math.round(promedio))}</strong> casos/mes
        </div>
      </header>

      {!items.length ? (
        <div className="det-empty">Sin datos para el período seleccionado</div>
      ) : (
        <div className="det-chart">
          <div className="det-chart__plot">
            {promedio > 0 && (
              <div className="det-chart__avg" style={{ bottom: `${(promedio / top) * 100}%` }}>
                <span>Prom. {fmtNum(Math.round(promedio))}</span>
              </div>
            )}
            {items.map((d) => (
              <div key={d.mes} className="det-chart__col" title={`${d.mes}: ${fmtNum(d.total)} casos`}>
                <span className="det-chart__val">{fmtNum(d.total)}</span>
                <div className="det-chart__bar" style={{ height: `${(d.total / top) * 100}%` }} />
              </div>
            ))}
          </div>
          <div className="det-chart__axis">
            {items.map((d) => (
              <span key={d.mes}>{monthShort(d.mes)}</span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function FuentesSolicitud({ data }: { data: Fuente[] }) {
  const total = React.useMemo(() => (data ?? []).reduce((s, d) => s + (d.total || 0), 0), [data]);
  const ordered = [...(data ?? [])].sort((a, b) => b.total - a.total);

  return (
    <>
      <header className="det-head">
        <h4 className="det-title">Fuentes de solicitud</h4>
        {total > 0 && <span className="det-sub">{fmtNum(total)} casos</span>}
      </header>

      {total === 0 ? (
        <div className="det-empty">Sin datos para el período seleccionado</div>
      ) : (
        <>
          <div className="det-stack" aria-label="Distribución por fuente">
            {ordered.map((f) => (
              <div
                key={f.label}
                className="det-stack__seg"
                style={{
                  width: `${ratio(f.total, total) * 100}%`,
                  background: COLORS[f.label] ?? fallbackColor,
                }}
                title={`${f.label}: ${fmtNum(f.total)} (${fmtPct(ratio(f.total, total))})`}
              />
            ))}
          </div>
          <ul className="det-legend">
            {ordered.map((f) => (
              <li key={f.label} title={`${fmtNum(f.total)} casos`}>
                <span className="det-legend__dot" style={{ background: COLORS[f.label] ?? fallbackColor }} />
                <span className="det-legend__lbl">{f.label}</span>
                <span className="det-legend__pct">{fmtPct(ratio(f.total, total), 0)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function TablaTop({ data, total, colLabel }: { data: TopCategoria[]; total: number; colLabel: string }) {
  if (!data?.length) {
    return <div className="det-empty">Sin datos para el período seleccionado</div>;
  }
  const suma = data.reduce((s, d) => s + d.total, 0);

  return (
    <>
      <table className="det-table">
        <thead>
          <tr>
            <th>{colLabel}</th>
            <th className="num">Casos</th>
            <th className="num">% Total</th>
          </tr>
        </thead>
        <tbody>
          {data.map((c) => (
            <tr key={c.nombre}>
              <td>
                <span className="det-table__name" title={c.nombre}>
                  <span className="det-dot is-accent" />
                  {c.nombre || "(En blanco)"}
                </span>
              </td>
              <td className="num strong">{fmtNum(c.total)}</td>
              <td className="num accent">{fmtPct(ratio(c.total, total))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <footer className="det-foot">
        Total top {data.length}: <strong>{fmtNum(suma)}</strong> casos ({fmtPct(ratio(suma, total))} del total)
      </footer>
    </>
  );
}

function TablaResolutores({ data }: { data: ResolutorDetalle[] }) {
  const lista = data ?? [];

  return (
    <>
      <header className="det-head">
        <div>
          <h4 className="det-title">Desempeño Operativo por Resolutor</h4>
          <p className="det-sub">Carga, oportunidad de cierre y calidad ANS</p>
        </div>
        <span className="det-sub">{lista.length} resolutores</span>
      </header>

      {!lista.length ? (
        <div className="det-empty">Sin datos para el período seleccionado</div>
      ) : (
        <>
          <div className="det-table-wrap">
            <table className="det-table">
              <thead>
                <tr>
                  <th>Resolutor</th>
                  <th className="num">A tiempo</th>
                  <th className="num">Vencidos</th>
                  <th className="num">En curso</th>
                  <th className="num">Total</th>
                  <th className="num">Efectividad</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((r) => (
                  <tr key={r.correo || r.nombre}>
                    <td>
                      <div className="det-person">
                        <span className="det-avatar" aria-hidden="true">
                          {initials(r.nombre)}
                        </span>
                        <span className="det-person__meta">
                          <span className="det-person__name" title={r.nombre}>
                            {r.nombre}
                          </span>
                          {r.correo && (
                            <span className="det-person__mail" title={r.correo}>
                              {r.correo}
                            </span>
                          )}
                        </span>
                      </div>
                    </td>
                    <td className="num ok">{fmtNum(r.at ?? 0)}</td>
                    <td className="num late">{fmtNum(r.vencidos ?? 0)}</td>
                    <td className="num">{fmtNum(r.enCurso ?? 0)}</td>
                    <td className="num strong">{fmtNum(r.total)}</td>
                    <td className="num strong">{fmtPct(r.porcentaje)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

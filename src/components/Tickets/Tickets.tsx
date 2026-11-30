// src/components/Tickets/Tickets.tsx
import * as React from "react";
import { CaseDetail } from "../DetallesTickets/DetallesTickets";
import "./Tickets.css";
import { useAuth } from "../../auth/authContext";
import { useGraphServices } from "../../graph/GrapServicesContext";
import type { SortDir, SortField, Ticket } from "../../Models/Tickets";
import { toISODateTimeFlex } from "../../utils/Date";
import { useUserRole } from "../../Funcionalidades/auth/Usuarios";
import { useRepositories } from "../../repositories/repositoriesContext";
import { useTickets } from "../../Funcionalidades/Tickets/hooks/useTickets";
import { calcularColorEstado } from "../../Funcionalidades/Tickets/utils/ticketsColors";
import type { TicketFilterMode } from "../../Funcionalidades/Tickets/hooks/ticketHooks.types";
import { getXMonthsBackRange } from "../../utils/Date";

function iniciales(nombre?: string) {
  return (
    (nombre ?? "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "?"
  );
}

function SortTh({
  field,
  label,
  sorts,
  toggleSort,
}: {
  field: SortField;
  label: string;
  sorts: Array<{ field: SortField; dir: SortDir }>;
  toggleSort: (f: SortField, multi: boolean) => void;
}) {
  return (
    <th
      role="button"
      tabIndex={0}
      aria-label={`Ordenar por ${label}`}
      onClick={(e) => toggleSort(field, e.shiftKey)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") toggleSort(field, e.shiftKey);
      }}
    >
      {label} {renderSortIndicator(field, sorts)}
    </th>
  );
}

function renderSortIndicator(
  field: SortField,
  sorts: Array<{ field: SortField; dir: SortDir }>,
) {
  const idx = sorts.findIndex((s) => s.field === field);
  if (idx < 0) return null;
  const dir = sorts[idx].dir === "asc" ? "▲" : "▼";
  return (
    <span style={{ marginLeft: 6, opacity: 0.85 }}>
      {dir}
      {sorts.length > 1 ? ` ${idx + 1}` : ""}
    </span>
  );
}

type TablaTicketsProps = { onNuevoTicket?: () => void };
const TABS: { mode: TicketFilterMode; label: string }[] = [
  { mode: "Todos", label: "Todos" },
  { mode: "En curso", label: "Abiertos" },
  { mode: "Mis asignados", label: "Mis asignados" },
  { mode: "Vencidos", label: "Vencidos" },
  { mode: "Pausados", label: "Pausados" },
  { mode: "Cerrados", label: "Cerrados" },
];

export default function TablaTickets({
  onNuevoTicket,
}: TablaTicketsProps = {}) {
  const { account } = useAuth();
  const userMail = account?.username ?? "";
  const userRole = useUserRole(userMail);
  const isPrivileged =
    userRole.role === "Administrador" ||
    userRole.role === "Tecnico" ||
    userRole.role === "Técnico";

  const { graph } = useGraphServices();
  const { tickets } = useRepositories();
  const {
    fuenteFilter,
    setFuenteFilter,
    inProgressTickets,
    loadAll,
    search,
    setSearch,
    rows,
    loading,
    error,
    filterMode,
    range,
    pageSize,
    pageIndex,
    hasNext,
    sorts,
    setFilterMode,
    setRange,
    setPageSize,
    updateSelectedTicket,
    nextPage,
    prevPage,
    toggleSort,
    outOfTimeTickets,
    dueSoonTickets,
    totalFiltered,
    setPageIndex,
  } = useTickets({
    graph,
    TicketsSvc: tickets!,
    userMail,
    role: userRole.role,
  });
  const abiertos = inProgressTickets + outOfTimeTickets;
  const pctATiempo = abiertos
    ? Math.round((inProgressTickets / abiertos) * 100)
    : 0;

  const tabCount: Partial<Record<TicketFilterMode, number>> = {
    "En curso": abiertos,
    Vencidos: outOfTimeTickets,
  };

  const limpiarFiltros = () => {
    setSearch("");
    setFuenteFilter("");
    setFilterMode("En curso");
    setRange(getXMonthsBackRange({ MonthQuantity: 2 }));
  };

  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const desde = totalFiltered ? (pageIndex - 1) * pageSize + 1 : 0;
  const hasta = Math.min(pageIndex * pageSize, totalFiltered);

  // páginas a mostrar: 1 … actual-1, actual, actual+1 … última
  const paginas = React.useMemo(() => {
    const set = new Set([
      1,
      totalPages,
      pageIndex - 1,
      pageIndex,
      pageIndex + 1,
    ]);
    const lista = [...set]
      .filter((p) => p >= 1 && p <= totalPages)
      .sort((a, b) => a - b);
    const out: (number | "…")[] = [];
    lista.forEach((p, i) => {
      if (i > 0 && p - lista[i - 1] > 1) out.push("…");
      out.push(p);
    });
    return out;
  }, [pageIndex, totalPages]);

  // Búsqueda local SOLO sobre la página visible (si quieres global, hay que mover a OData)

  const [ticketSeleccionado, setTicketSeleccionado] =
    React.useState<Ticket | null>(null);

  const handleTicketChanged = React.useCallback(() => {
    loadAll();
  }, [loadAll]);

  React.useEffect(() => {
    if (!ticketSeleccionado) return;

    const load = async () => {
      // Si no está en la página, consultar el backend
      const updatedRemote = await updateSelectedTicket(
        ticketSeleccionado.ID ?? "",
      );
      if (updatedRemote) {
        setTicketSeleccionado(updatedRemote.data);
      }
    };

    load();
  }, [rows]);
  return (
    <div className="tabla-tickets">
      {!ticketSeleccionado && (
        <header className="tickets-header">
          <div className="tickets-header__text">
            <h1 className="tickets-header__title">
              Gestión de Tickets
              <span className="tickets-header__badge">En vivo</span>
            </h1>
            <p className="tickets-header__subtitle">
              Monitoreo, atención y cumplimiento de ANS de la operación de TI en
              tiendas y oficinas
            </p>
          </div>
          <div className="tickets-header__actions">
            {onNuevoTicket && (
              <button
                type="button"
                className="tickets-btn tickets-btn--primary"
                onClick={onNuevoTicket}
              >
                + Nuevo ticket
              </button>
            )}
          </div>
        </header>
      )}

      {!ticketSeleccionado && (
        <section className="tickets-kpis">
          <article className="tickets-kpi">
            <span className="tickets-kpi__label">Total tickets abiertos</span>
            <strong className="tickets-kpi__value">{abiertos}</strong>
          </article>
          <article className="tickets-kpi tickets-kpi--ok">
            <span className="tickets-kpi__label">
              Tickets a tiempo{" "}
              <em className="tickets-kpi__tag">{pctATiempo}% ANS</em>
            </span>
            <strong className="tickets-kpi__value">{inProgressTickets}</strong>
            <span className="tickets-kpi__foot">
              Dentro de la ventana de ANS
            </span>
          </article>

          <article className="tickets-kpi tickets-kpi--warn">
            <span className="tickets-kpi__label">
              Tickets por vencer{" "}
              <em className="tickets-kpi__tag">&lt; 50% tiempo</em>
            </span>
            <strong className="tickets-kpi__value">{dueSoonTickets}</strong>
            <span className="tickets-kpi__foot">
              Requieren resolución prioritaria
            </span>
          </article>

          <article className="tickets-kpi tickets-kpi--danger">
            <span className="tickets-kpi__label">
              Tickets vencidos{" "}
              <em className="tickets-kpi__tag">Fuera de ANS</em>
            </span>
            <strong className="tickets-kpi__value">{outOfTimeTickets}</strong>
            <span className="tickets-kpi__foot">Atención crítica</span>
          </article>
        </section>
      )}

      {!ticketSeleccionado && (
        <nav className="tickets-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.mode}
              type="button"
              role="tab"
              aria-selected={filterMode === t.mode}
              className={`tickets-tab ${filterMode === t.mode ? "is-active" : ""}`}
              onClick={() => setFilterMode(t.mode)}
            >
              {t.label}
              {tabCount[t.mode] != null && (
                <span
                  className={`tickets-tab__count ${t.mode === "Vencidos" ? "is-danger" : ""}`}
                >
                  {tabCount[t.mode]}
                </span>
              )}
            </button>
          ))}
        </nav>
      )}

      {!ticketSeleccionado && (
        <div className="tickets-filtros">
          <label className="tickets-filtros__search">
            <span aria-hidden="true">🔍</span>
            <input
              type="text"
              placeholder="Buscar por ID, asunto, solicitante, resolutor"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>

          <select
            value={fuenteFilter}
            onChange={(e) => setFuenteFilter(e.target.value)}
            title="Fuente"
          >
            <option value="">Todas las fuentes</option>
            <option value="Disponibilidad">Disponibilidad</option>
          </select>

          <div className="tickets-filtros__range">
            <input
              type="date"
              value={range.from}
              onChange={(e) => setRange({ ...range, from: e.target.value })}
              title="Desde"
            />
            <span aria-hidden="true">→</span>
            <input
              type="date"
              value={range.to}
              onChange={(e) => setRange({ ...range, to: e.target.value })}
              title="Hasta"
            />
          </div>

          <button
            type="button"
            className="tickets-filtros__clear"
            onClick={limpiarFiltros}
          >
            ↺ Limpiar
          </button>
        </div>
      )}

      {/* Estados */}
      {loading && <p>Cargando tickets…</p>}
      {error && <p style={{ color: "#b91c1c" }}>{error}</p>}
      {!loading && !error && rows.length === 0 && !ticketSeleccionado && (
        <p>No hay tickets para los filtros seleccionados.</p>
      )}

      {/* Tabla o Detalle */}
      {ticketSeleccionado ? (
        <CaseDetail
          onVolver={() => setTicketSeleccionado(null)}
          ticket={ticketSeleccionado}
          role={userRole.role}
          onDocumentar={handleTicketChanged}
        />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <SortTh
                  field="id"
                  label="ID"
                  sorts={sorts}
                  toggleSort={toggleSort}
                />
                <SortTh
                  field="Title"
                  label="Asunto y categoría"
                  sorts={sorts}
                  toggleSort={toggleSort}
                />
                <th>Solicitante</th>
                <SortTh
                  field="resolutor"
                  label="Resolutor"
                  sorts={sorts}
                  toggleSort={toggleSort}
                />
                <SortTh
                  field="FechaApertura"
                  label="Apertura"
                  sorts={sorts}
                  toggleSort={toggleSort}
                />
                <SortTh
                  field="TiempoSolucion"
                  label="Fecha máxima"
                  sorts={sorts}
                  toggleSort={toggleSort}
                />
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((ticket) => (
                <tr
                  key={ticket.ID}
                  onClick={() => setTicketSeleccionado(ticket)}
                  tabIndex={0}
                  onKeyDown={(e) =>
                    (e.key === "Enter" || e.key === " ") &&
                    setTicketSeleccionado(ticket)
                  }
                >
                  <td className="tickets-td-id">#{ticket.ID}</td>

                  <td>
                    <div className="tickets-cell__main">
                      <span title={ticket.AsuntoTicket}>
                        {ticket.AsuntoTicket}
                      </span>
                      {ticket.ANS && (
                        <em className="tickets-badge">{ticket.ANS}</em>
                      )}
                    </div>
                    <div className="tickets-cell__sub">
                      {[ticket.Categoria, ticket.SubCategoria, ticket.Articulo]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </td>

                  <td>
                    <div
                      className="tickets-cell__main"
                      title={ticket.Solicitante}
                    >
                      {ticket.Solicitante}
                    </div>
                    <div className="tickets-cell__sub">{ticket.Fuente}</div>
                  </td>

                  <td>
                    <div
                      className="tickets-resolutor"
                      title={ticket.Nombreresolutor}
                    >
                      <span className="tickets-avatar">
                        {iniciales(ticket.Nombreresolutor)}
                      </span>
                      <span>{ticket.Nombreresolutor || "Sin asignar"}</span>
                    </div>
                  </td>

                  <td className="tickets-td-fecha">
                    {toISODateTimeFlex(ticket.FechaApertura) || "–"}
                  </td>
                  <td className="tickets-td-fecha">
                    {toISODateTimeFlex(ticket.FechaMaxima) || "N/A"}
                  </td>

                  <td>
                    <span
                      className="estado-circulo"
                      style={{ backgroundColor: calcularColorEstado(ticket) }}
                      title={ticket.Estadodesolicitud || "Sin estado"}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Paginación servidor */}
          {rows.length > 0 && (
            <div className="paginacion">
              <span className="paginacion__info">
                Mostrando <b>{desde}</b> a <b>{hasta}</b> de{" "}
                <b>{totalFiltered}</b> tickets
              </span>

              {isPrivileged && (
                <label className="paginacion__size">
                  Filas por página:
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(parseInt(e.target.value, 10))}
                    disabled={loading}
                  >
                    {[10, 15, 20, 50, 100].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <nav className="paginacion__pages" aria-label="Paginación">
                <button onClick={prevPage} disabled={loading || pageIndex <= 1}>
                  ‹ Anterior
                </button>
                {paginas.map((p, i) =>
                  p === "…" ? (
                    <span key={`e${i}`} className="paginacion__dots">
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      className={p === pageIndex ? "is-active" : ""}
                      aria-current={p === pageIndex ? "page" : undefined}
                      onClick={() => setPageIndex(p)}
                      disabled={loading}
                    >
                      {p}
                    </button>
                  ),
                )}
                <button onClick={nextPage} disabled={loading || !hasNext}>
                  Siguiente ›
                </button>
              </nav>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

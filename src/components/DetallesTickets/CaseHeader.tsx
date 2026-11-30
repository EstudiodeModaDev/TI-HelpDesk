import type * as React from "react";
import type { Ticket } from "../../Models/Tickets";

const badgeClassByEstado = (estado?: string | null) => {
  if (estado === "Cerrado") return "is-closed";
  if (estado === "En Atención") return "is-open";
  return "is-out";
};

type CaseHeaderProps = {
  ticket: Ticket;
  onVolver: () => void;
  actions?: React.ReactNode;
};

export default function CaseHeader({
  ticket,
  onVolver,
  actions,
}: CaseHeaderProps) {
  return (
    <header className="cd-hero">
      <div className="cd-hero__bar">
        <button type="button" className="cd-btn" onClick={onVolver}>
          ← Volver a tickets
        </button>
        {actions && <div className="cd-hero__actions">{actions}</div>}
      </div>

      <div className="cd-hero__body">
        <div className="cd-hero__text">
          <h2 className="cd-hero__id">#{ticket.ID}</h2>
          <p className="cd-hero__title">{ticket.AsuntoTicket}</p>
        </div>

        <div className="cd-hero__badges">
          <span
            className={`cd-badge ${badgeClassByEstado(ticket.Estadodesolicitud)}`}
            title={ticket.Estadodesolicitud ?? ""}
          >
            ● {ticket.Estadodesolicitud}
          </span>
          {ticket.ANS && <span className="cd-chip">{ticket.ANS}</span>}
        </div>
      </div>
    </header>
  );
}

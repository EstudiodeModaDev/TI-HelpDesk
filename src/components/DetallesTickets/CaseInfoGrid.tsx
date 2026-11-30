import * as React from "react";
import type { Ticket } from "../../Models/Tickets";
import { ParseDateShow } from "../../utils/Date";
import Trunc from "../Trunc/trunc";
import HtmlContent from "../Renderizador/Renderizador";

function iniciales(nombre?: string | null) {
  return (
    (nombre ?? "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "?"
  );
}

function Dato({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="cd-dato">
      <span className="cd-dato__label">{label}</span>
      <div className="cd-dato__value">{children}</div>
    </div>
  );
}

function Persona({
  rol,
  nombre,
  onEdit,
}: {
  rol: string;
  nombre?: string | null;
  onEdit?: () => void;
}) {
  const texto = nombre || "Sin asignar";
  return (
    <div className="cd-persona">
      <span className="cd-avatar">{iniciales(nombre)}</span>
      <div className="cd-persona__text">
        <span className="cd-dato__label">{rol}</span>
        {onEdit ? (
          <button type="button" className="as-text" onClick={onEdit}>
            <Trunc text={texto} lines={1} maxLenght={30} />
          </button>
        ) : (
          <Trunc text={texto} lines={1} maxLenght={30} />
        )}
      </div>
    </div>
  );
}

/* ===== Columna izquierda: descripción ===== */
export function CaseDescription({ ticket }: { ticket: Ticket }) {
  return (
    <section className="cd-card">
      <div className="cd-card__head cd-desc__head">
        <div>
          <strong>{ticket.Solicitante || "Solicitante"}</strong>
          <small>Reportado vía {ticket.Fuente || "—"}</small>
        </div>
        <span className="cd-chip">
          {ParseDateShow(ticket.FechaApertura ?? "") ?? "—"}
        </span>
      </div>
      <div className="html-trunc cd-desc__body">
        <HtmlContent html={ticket.Descripcion ?? ""} />
      </div>
    </section>
  );
}

/* ===== Columna derecha: detalles y personas ===== */
type CaseInfoGridProps = {
  ticket: Ticket;
  canRecategorizar: boolean;
  canReasingar: boolean;
  onOpenCategoria: () => void;
  onOpenObservador: () => void;
  onOpenResolutor: () => void;
  onOpenFuente: () => void;
};

export default function CaseInfoGrid({
  ticket,
  canRecategorizar,
  onOpenCategoria,
  onOpenObservador,
  onOpenResolutor,
  onOpenFuente,
  canReasingar,
}: CaseInfoGridProps) {
  const categoria = [ticket.Categoria, ticket.SubCategoria, ticket.Articulo]
    .filter(Boolean)
    .join(" › ");

  return (
    <>
      <section className="cd-card">
        <h3 className="cd-card__title">Detalles técnicos</h3>

        <Dato label="Fecha de apertura">
          <span className="cd-mono">
            {ParseDateShow(ticket.FechaApertura ?? "") ?? "—"}
          </span>
        </Dato>

        <Dato label="Fecha máxima ANS">
          <span className="cd-mono">
            {ParseDateShow(ticket.FechaMaxima ?? "") ?? "—"}
          </span>
        </Dato>

        <Dato label="Fuente de solicitud">
          {canRecategorizar ? (
            <button
              type="button"
              className="cd-chip cd-chip--btn"
              onClick={onOpenFuente}
            >
              {ticket.Fuente || "Sin fuente"}
            </button>
          ) : (
            <span className="cd-chip">{ticket.Fuente || "Sin fuente"}</span>
          )}
        </Dato>

        <Dato label="Categoría de servicio">
          {canRecategorizar ? (
            <button type="button" className="as-text" onClick={onOpenCategoria}>
              <Trunc text={categoria || "Sin categoría"} lines={2} />
            </button>
          ) : (
            <Trunc text={categoria || "Sin categoría"} lines={2} />
          )}
        </Dato>

        <Dato label="ANS">{ticket.ANS ?? "N/A"}</Dato>
      </section>

      <section className="cd-card">
        <h3 className="cd-card__title">Personas involucradas</h3>
        <Persona rol="Solicitante" nombre={ticket.Solicitante} />
        <Persona
          rol="Resolutor asignado"
          nombre={ticket.Nombreresolutor}
          onEdit={canReasingar ? onOpenResolutor : undefined}
        />
        <Persona
          rol="Observador"
          nombre={ticket.Observador}
          onEdit={canRecategorizar ? onOpenObservador : undefined}
        />
      </section>
    </>
  );
}

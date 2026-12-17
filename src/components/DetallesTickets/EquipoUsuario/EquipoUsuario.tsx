import * as React from "react";
import { snipeIT, type ActivoSnipe } from "../../../Services/SnipeIT.service";
import "./EquipoUsuario.css";

const fecha = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("es-CO") : "—";

function antiguedad(d?: string | null) {
  if (!d) return "—";
  const meses = Math.floor(
    (Date.now() - new Date(d).getTime()) / (1000 * 60 * 60 * 24 * 30.44),
  );
  const a = Math.floor(meses / 12),
    m = meses % 12;
  return a
    ? `${a} año${a > 1 ? "s" : ""}${m ? ` y ${m} mes${m > 1 ? "es" : ""}` : ""}`
    : `${m} mes${m !== 1 ? "es" : ""}`;
}

export default function EquiposUsuario({ correo }: { correo?: string }) {
  const [activos, setActivos] = React.useState<ActivoSnipe[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (!correo) {
      setError("El ticket no tiene correo del solicitante");
      setLoading(false);
      return;
    }
    snipeIT("activos", { correo })
      .then((r) =>
        r.ok
          ? setActivos(r.activos ?? [])
          : setError(r.errores?.join(", ") ?? "Error"),
      )
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [correo]);

  if (loading) return <p className="eu-empty">Consultando Snipe-IT…</p>;
  if (error) return <p className="eu-error">{error}</p>;
  if (!activos.length)
    return <p className="eu-empty">Este usuario no tiene equipos asignados.</p>;

  return (
    <div className="eu-grid">
      {activos.map((a) => {
        const vigente = a.garantiaVence
          ? new Date(a.garantiaVence) >= new Date()
          : null;
        return (
          <article key={a.id} className="eu-card">
            <header className="eu-card__head">
              <strong>
                {a.marca} {a.modelo}
              </strong>
              <span className="eu-muted">{a.categoria}</span>
            </header>
            <dl className="eu-dl">
              <dt>Placa</dt>
              <dd>{a.placa}</dd>
              <dt>Serial</dt>
              <dd>{a.serial || "—"}</dd>
              <dt>Estado</dt>
              <dd>{a.estado ?? "—"}</dd>
              <dt>Fecha de compra</dt>
              <dd>{fecha(a.compra)}</dd>
              <dt>Antigüedad</dt>
              <dd>{antiguedad(a.compra)}</dd>
              <dt>Garantía</dt>
              <dd>
                {fecha(a.garantiaVence)}{" "}
                {vigente !== null && (
                  <span className={`eu-chip ${vigente ? "is-ok" : "is-off"}`}>
                    {vigente ? "Vigente" : "Vencida"}
                  </span>
                )}
              </dd>
              <dt>Fin de vida</dt>
              <dd>{fecha(a.finVida)}</dd>
              <dt>Asignado desde</dt>
              <dd>{fecha(a.asignadoDesde)}</dd>
              <dt>Ubicación</dt>
              <dd>{a.ubicacion ?? "—"}</dd>
            </dl>
            <a
              className="eu-link"
              href={a.url}
              target="_blank"
              rel="noreferrer"
            >
              Ver en Snipe-IT ↗
            </a>
          </article>
        );
      })}
    </div>
  );
}

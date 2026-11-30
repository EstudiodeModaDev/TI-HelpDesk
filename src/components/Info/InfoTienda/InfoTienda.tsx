import type { ReactNode } from "react";
import "./InfoTienda.css";

import type { useInfoInternetTiendas } from "../../../Funcionalidades/operations/InfoTienda";
import type { InfoInternetTienda } from "../../../Models/Internet";

type Props = ReturnType<typeof useInfoInternetTiendas>;

/* 1) render con segundo parámetro OPCIONAL */
type Column<K extends keyof InfoInternetTienda = keyof InfoInternetTienda> = {
  key: K;
  label: string;
  render?: (v: InfoInternetTienda[K], row?: InfoInternetTienda) => ReactNode;
};

/* 2) COLS: usa (v, _row) o solo (v) gracias al row opcional */
const COLS = [
  { key: "Tienda", label: "Tienda" },
  { key: "Correo", label: "Correo" },
  { key: "Sociedad", label: "Empresa" },
  { key: "Nit", label: "NIT" },
  { key: "Ciudad", label: "Ciudad" },
  { key: "CentroComercial", label: "Centro Comercial" },
  { key: "Direccion", label: "Dirección" },
  { key: "Local", label: "Local" },
  { key: "Proveedor", label: "Proveedor de servicio" },
  { key: "Identificador", label: "Identificador" },
  { key: "Comparte", label: "¿Comparte servicio?" },
  { key: "Nota", label: "Comparte con" },
] satisfies readonly Column[];
export default function StoreInfoPanel(p: Props) {
  return (
    <section className="store-info">
      <form
        className="info-filtros"
        onSubmit={(e) => {
          e.preventDefault();
          p.loadQuery();
        }}
      >
        <input
          type="search"
          className="info-input info-filtros__buscar"
          value={p.query}
          onChange={(e) => p.setQuery(e.target.value)}
          placeholder="Tienda, correo o identificador…"
          aria-label="Buscar tienda"
        />
        <button type="submit" className="info-btn-primary" disabled={p.loading}>
          {p.loading ? "Buscando…" : "Buscar"}
        </button>
        <button type="button" className="info-btn-link" onClick={p.limpiar}>
          Limpiar
        </button>

        <label className="info-filtro">
          Ciudad:
          <select
            className="info-select"
            value={p.ciudad}
            onChange={(e) => p.setCiudad(e.target.value)}
          >
            <option value="">Todas las ciudades</option>
            {p.opciones.ciudades.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        {/* Operador y Comparte: misma estructura, con p.operador / p.opciones.operadores
      y p.comparte / p.opciones.comparte */}

        <span className="info-filtros__total">
          Mostrando <b>{p.total}</b> de <b>{p.allRows.length}</b> tiendas
        </span>
      </form>

      {p.error && <div className="alert-error mt-4">{p.error}</div>}

      <div className="store-card">
        <div className="store-scroll">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                {COLS.map((c) => (
                  <th key={c.key} scope="col">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {p.pageRows.length === 0 && (
                <tr>
                  <td className="px-4 py-3 text-sm" colSpan={COLS.length}>
                    {p.loading ? "Cargando…" : "Sin resultados"}
                  </td>
                </tr>
              )}

              {p.pageRows.map((r) => (
                <tr key={r.ID}>
                  {COLS.map((c) => {
                    const v = r[c.key];
                    return (
                      <td key={c.key} className="px-4 py-3 text-sm">
                        {String(v ?? "N/A")}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="info-paginacion">
          <span>
            Mostrando <b>{p.rangeStart}</b> a <b>{p.rangeEnd}</b> de{" "}
            <b>{p.total}</b> tiendas
          </span>
          <label>
            Mostrar
            <select
              className="info-select"
              value={p.pageSize}
              onChange={(e) => p.setPageSize(Number(e.target.value))}
            >
              {[15, 30, 50].map((n) => (
                <option key={n} value={n}>
                  {n} filas
                </option>
              ))}
            </select>
          </label>
          <div className="info-paginacion__nav">
            <button
              type="button"
              className="info-btn"
              disabled={p.pageIndex <= 1}
              onClick={() => p.setPageIndex(p.pageIndex - 1)}
            >
              ‹ Anterior
            </button>
            <span>
              Página {p.pageIndex} de {p.totalPages}
            </span>
            <button
              type="button"
              className="info-btn"
              disabled={p.pageIndex >= p.totalPages}
              onClick={() => p.setPageIndex(p.pageIndex + 1)}
            >
              Siguiente ›
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

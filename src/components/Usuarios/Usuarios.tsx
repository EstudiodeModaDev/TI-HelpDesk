import React from "react";
import { useUsuarios } from "../../Funcionalidades/auth/Usuarios";
import { useGraphServices } from "../../graph/GrapServicesContext";
import "./Usuarios.css";
import { useFranquicias } from "../../Funcionalidades/access/Franquicias";
import { useConfirm } from "../ModalDelete/ConfirmProvider";
import NuevoTecnico from "./AgregarUsuarios/AgregarUsuarios";
import NuevaFranquicia from "./AgregarFranquicias/AgregarFranquicias";

export default function UsuariosPanel() {
  const { Usuarios, Franquicias } = useGraphServices();
  const { administradores, tecnicos, loading, deleteUser } =
    useUsuarios(Usuarios);
  const { franquicias, loading: loadingFranq } = useFranquicias(Franquicias);

  const [search, setSearch] = React.useState("");
  const [mostrar, setMostrar] = React.useState<string>("Franquicias");
  const [modalAgregar, setModalAgregar] = React.useState<boolean>(false);

  const filteredTecnicos = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tecnicos;
    return tecnicos.filter((t) => {
      const texto = `${t.Title ?? ""} ${t.Correo ?? ""}`.toLowerCase();
      return texto.includes(q);
    });
  }, [tecnicos, search]);

  const filteredFranquicias = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return franquicias;
    return franquicias.filter((t) => {
      const texto = `${t.Title ?? ""} ${t.Correo ?? ""}`.toLowerCase();
      return texto.includes(q);
    });
  }, [franquicias, search]);

  const filteredAdmin = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return administradores;
    return administradores.filter((t) => {
      const texto = `${t.Title ?? ""} ${t.Correo ?? ""}`.toLowerCase();
      return texto.includes(q);
    });
  }, [administradores, search]);

  const confirm = useConfirm();

  const PAGE_SIZES = [10, 20, 50];
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  // La lista que se ve según la pestaña
  const lista =
    mostrar === "Franquicias"
      ? filteredFranquicias
      : mostrar === "Tecnico"
        ? filteredTecnicos
        : filteredAdmin;

  const total = lista.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const rangeStart = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, total);

  // Corta cualquier lista a la página actual, conservando su tipo
  const paginar = <T,>(arr: T[]): T[] =>
    arr.slice((page - 1) * pageSize, page * pageSize);

  // Volver a la página 1 al cambiar de pestaña, búsqueda o tamaño
  React.useEffect(() => {
    setPage(1);
  }, [mostrar, search, pageSize]);
  async function handleDelete(t: { Id: string; Title?: string }) {
    const ok = await confirm({
      title: "Eliminar tarea",
      message: (
        <>
          ¿Seguro que deseas eliminar <b>{t.Title ?? "esta tarea"}</b>?<br />
          <small>Esta acción no se puede deshacer.</small>
        </>
      ),
      confirmText: "Eliminar",
      cancelText: "Cancelar",
      destructive: true,
    });
    if (!ok) return;

    await deleteUser(t.Id);
  }

  return (
    <section className="users-page" aria-label="Gestión de usuarios">
      <header className="users-header">
        <h2>{mostrar}</h2>

        <div className="users-toolbar">
          <button
            type="button"
            className="btn btn-primary-final users-add-btn"
            onClick={() => setModalAgregar(true)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2.5"
              fill="none"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            {mostrar === "Franquicias"
              ? "Nueva franquicia"
              : mostrar === "Tecnico"
                ? "Nuevo técnico"
                : "Nuevo administrador"}
          </button>
        </div>
      </header>

      <div className="users-card">
        <nav className="users-tabs" role="tablist" aria-label="Tipo de usuario">
          {[
            {
              key: "Franquicias",
              label: "Franquicias",
              count: franquicias.length,
            },
            {
              key: "Tecnico",
              label: "Resolutores / Técnicos",
              count: tecnicos.length,
            },
            {
              key: "Administrador",
              label: "Administradores",
              count: administradores.length,
            },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={mostrar === t.key}
              className={`users-tab ${mostrar === t.key ? "is-active" : ""}`}
              onClick={() => setMostrar(t.key)}
            >
              {t.label} ({t.count})
            </button>
          ))}
        </nav>

        <div className="users-filters">
          <input
            className="users-search"
            placeholder="Buscar por nombre o correo..."
            aria-label="Buscar usuario"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="users-table-wrap">
          <table className="users-table">
            <colgroup>
              <col style={{ width: "44%" }} />
              <col style={{ width: "36%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "4%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>{mostrar === "Franquicias" ? "Contacto" : "Rol"}</th>
                <th> </th> {/* pon texto o &nbsp; para asegurar la columna */}
              </tr>
            </thead>

            <tbody>
              {mostrar === "Tecnico" &&
                paginar(filteredTecnicos).map((u) => (
                  <tr key={u.Id}>
                    <td>
                      <div className="cell-name">{u.Title}</div>
                    </td>

                    <td>
                      <div className="cell-name">{u.Correo}</div>
                    </td>

                    <td>{u.Rol || "—"}</td>

                    <td className="cell-actions">
                      <button
                        type="button"
                        className="icon-btn danger"
                        title="Eliminar"
                        aria-label={`Eliminar ${u.Title}`}
                        onClick={() =>
                          handleDelete({
                            Id: String(u.Id ?? ""),
                            Title: u.Title,
                          })
                        }
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2"
                          fill="none"
                        >
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                          <path d="M10 11v6M14 11v6" />
                          <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))}
              {mostrar === "Administrador" &&
                paginar(filteredAdmin).map((u) => (
                  <tr key={u.Id}>
                    <td>
                      <div className="cell-name">{u.Title}</div>
                    </td>

                    <td>
                      <div className="cell-name">{u.Correo}</div>
                    </td>

                    <td>{u.Rol || "—"}</td>

                    <td className="cell-actions">
                      <button
                        type="button"
                        className="icon-btn danger"
                        title="Eliminar"
                        aria-label={`Eliminar ${u.Title}`}
                        onClick={() =>
                          handleDelete({
                            Id: String(u.Id ?? ""),
                            Title: u.Title,
                          })
                        }
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2"
                          fill="none"
                        >
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                          <path d="M10 11v6M14 11v6" />
                          <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))}
              {mostrar === "Franquicias" &&
                paginar(filteredFranquicias).map((u) => (
                  <tr key={u.Id}>
                    <td>
                      <div className="cell-name">{u.Title}</div>
                    </td>

                    <td>
                      <div className="cell-name">{u.Correo}</div>
                    </td>

                    <td>{u.Celular || "—"}</td>

                    <td className="cell-actions">
                      <button
                        type="button"
                        className="icon-btn danger"
                        title="Eliminar"
                        aria-label={`Eliminar ${u.Title}`}
                        onClick={() =>
                          handleDelete({
                            Id: String(u.Id ?? ""),
                            Title: u.Title,
                          })
                        }
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2"
                          fill="none"
                        >
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                          <path d="M10 11v6M14 11v6" />
                          <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))}

              {(loading || loadingFranq) && (
                <tr>
                  <td colSpan={4} className="empty-state">
                    No hay usuarios para los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="users-pagination">
          <span className="users-pagination__total">
            Mostrando <b>{rangeStart}</b> a <b>{rangeEnd}</b> de <b>{total}</b>
          </span>

          <label>
            Filas por página:{" "}
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
            >
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => setPage((p) => p - 1)}
            disabled={page <= 1}
          >
            ‹ Anterior
          </button>
          <span>
            Página {page} de {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= totalPages}
          >
            Siguiente ›
          </button>
        </div>
      </div>

      {(mostrar === "Tecnico" || mostrar === "Administrador") && (
        <NuevoTecnico
          modal
          tipo={mostrar}
          open={modalAgregar}
          onCancel={() => setModalAgregar(false)}
        />
      )}
      {mostrar === "Franquicias" && (
        <NuevaFranquicia
          modal
          open={modalAgregar}
          onCancel={() => setModalAgregar(false)}
        />
      )}
    </section>
  );
}

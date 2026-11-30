import * as React from "react";
import { BuscadorActivo } from "../Inventario/BuscadorActivo";
import Select, {
  components,
  type OptionProps,
  type SingleValue,
} from "react-select";
import "./NuevoTicketForm.css";
import "../../App.css";
import { useFranquicias } from "../../Funcionalidades/access/Franquicias";
import type { UserOption } from "../../Models/Commons";
import { useGraphServices } from "../../graph/GrapServicesContext";
import { useNuevoTicketForm } from "../../Funcionalidades/Tickets/NuevoTicket";
import { useWorkers } from "../../Funcionalidades/access/Workers";
import { useUserRole, useUsuarios } from "../../Funcionalidades/auth/Usuarios";
import RichTextBase64 from "../RichTextBase64/RichTextBase64";
import { norm } from "../../utils/Commons";
import RelacionadorMasiva from "../MasiveNonFather/masiva";
import { useAuth } from "../../auth/authContext";

import { useRepositories } from "../../repositories/repositoriesContext";
import type { ActivoTI } from "../../Models/ActivoTI";

export type UserOptionEx = UserOption & { source?: "Empleado" | "Franquicia" };
export type TreeOption = {
  value: string;
  label: string;
  meta: {
    catId: string | number;
    subId: string | number;
    artId: string | number;
    catTitle: string;
    subTitle: string;
    artTitle: string;
  };
};
function formatBytes(b: number) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
}

export default function NuevoTicketForm() {
  const {
    Categorias,
    SubCategorias,
    Articulos,
    Franquicias: FranquiciasSvc,
    Usuarios: UsuariosSPServiceSvc,
  } = useGraphServices();
  const { tickets, logs } = useRepositories();

  const [activosSeleccionados, setActivosSeleccionados] = React.useState<
    ActivoTI[]
  >([]);

  const { account } = useAuth();

  const userRole = useUserRole(account?.username);
  const {
    state,
    errors,
    submitting,
    categorias,
    subcategoriasAll,
    articulosAll,
    loadingCatalogos,
    setField,
    handleSubmit,
  } = useNuevoTicketForm({
    Categorias,
    SubCategorias,
    Articulos,
    Tickets: tickets!,
    Usuarios: UsuariosSPServiceSvc,
    Logs: logs!,
  });
  const {
    franqOptions,
    loading: loadingFranq,
    error: franqError,
  } = useFranquicias(FranquiciasSvc!);
  const {
    workersOptions,
    loadingWorkers,
    error: usersError,
  } = useWorkers({
    onlyEnabled: true,
  });
  const { UseruserOptions, loading, error } = useUsuarios(
    UsuariosSPServiceSvc!,
  );
  const opcionesFuentes = [
    { value: "Correo", label: "Correo" },
    { value: "Disponibilidad", label: "Disponibilidad" },
    { value: "Teams", label: "Teams" },
    { value: "Presencial", label: "Presencial" },
    { value: "WhatsApp", label: "WhatsApp" },
  ];
  const [masiva, setMasiva] = React.useState<boolean>(false);
  const [arrastrando, setArrastrando] = React.useState(false);

  const agregarArchivos = (files: FileList | null) => {
    if (!files?.length) return;
    const actuales = state.archivo as File[];
    const nuevos = Array.from(files).filter(
      (f) => !actuales.some((a) => a.name === f.name && a.size === f.size),
    );
    setField("archivo", [...actuales, ...nuevos]);
  };

  const quitarArchivo = (idx: number) =>
    setField(
      "archivo",
      (state.archivo as File[]).filter((_, i) => i !== idx),
    );
  const [categoriasProps, setCategoriasProps] = React.useState<{
    catId: number | null;
    subId: number | null;
    artId: number | null;
  }>({ artId: null, catId: null, subId: null });

  // ====== Combinar usuarios con franquicias
  const combinedOptions: UserOptionEx[] = React.useMemo(() => {
    const map = new Map<string, UserOptionEx>();
    for (const o of [...workersOptions, ...franqOptions]) {
      const key = (o.value || "").toLowerCase();
      if (!map.has(key)) map.set(key, o);
    }
    return Array.from(map.values()).sort((a, b) =>
      a.label.localeCompare(b.label),
    );
  }, [workersOptions, franqOptions]);

  const treeOptions: TreeOption[] = React.useMemo(() => {
    if (!categorias.length || !subcategoriasAll.length) return [];
    const subById = new Map(subcategoriasAll.map((s) => [String(s.ID), s]));
    const catById = new Map(categorias.map((c) => [String(c.ID), c]));

    const desdeArticulos = articulosAll.map((a) => {
      const sub = subById.get(String(a.Id_subCategoria));
      const cat = sub ? catById.get(String(sub.Id_categoria)) : undefined;

      const catTitle = cat?.Title ?? "(Sin categoría)";
      const subTitle = sub?.Title ?? "(Sin subcategoría)";
      const artTitle = a.Title ?? "(Artículo)";

      return {
        value: String(a.ID),
        label: `${catTitle} > ${subTitle} > ${artTitle}`,
        meta: {
          catId: sub?.Id_categoria ?? "",
          subId: a.Id_subCategoria ?? "",
          artId: a.ID ?? "",
          catTitle,
          subTitle,
          artTitle,
        },
      } as TreeOption;
    });

    // No todo el catálogo tiene artículo: las subcategorías sin ninguno se
    // ofrecen igual como hoja seleccionable, para poder calcular el ANS con
    // categoría + subcategoría solamente.
    const subIdsConArticulo = new Set(
      articulosAll.map((a) => String(a.Id_subCategoria)),
    );
    const desdeSubcategoriasSinArticulo = subcategoriasAll
      .filter((s) => !subIdsConArticulo.has(String(s.ID)))
      .map((s) => {
        const cat = catById.get(String(s.Id_categoria));
        const catTitle = cat?.Title ?? "(Sin categoría)";
        const subTitle = s.Title ?? "(Sin subcategoría)";

        return {
          value: `sub-${s.ID}`,
          label: `${catTitle} > ${subTitle} > (sin artículo)`,
          meta: {
            catId: s.Id_categoria ?? "",
            subId: s.ID ?? "",
            artId: "",
            catTitle,
            subTitle,
            artTitle: "",
          },
        } as TreeOption;
      });

    return [...desdeArticulos, ...desdeSubcategoriasSinArticulo].sort((x, y) =>
      x.label.localeCompare(y.label),
    );
  }, [categorias, subcategoriasAll, articulosAll]);

  const treeValue: TreeOption | null = React.useMemo(() => {
    if (!state.articulo && !state.articuloId) return null;

    const normArt = norm(state.articulo || "");
    const normCat = norm(state.categoria || "");
    const normSub = norm(state.subcategoria || "");

    const artId = String(state.articuloId ?? "");

    return (
      treeOptions.find(
        (o) =>
          (artId && String(o.meta.artId) === artId) ||
          (norm(o.meta.artTitle) === normArt &&
            norm(o.meta.catTitle) === normCat &&
            norm(o.meta.subTitle) === normSub),
      ) ?? null
    );
  }, [
    state.articulo,
    state.articuloId,
    state.categoria,
    state.subcategoria,
    treeOptions,
  ]);

  const userFilter = (option: any, raw: string) => {
    const q = norm(raw);
    if (!q) return true;
    const label = option?.label ?? "";
    const data = option?.data as UserOptionEx | undefined;
    const email = (data as any)?.email ?? "";
    const job = (data as any)?.jobTitle ?? "";
    const haystack = norm(`${label} ${email} ${job}`);
    return haystack.includes(q);
  };

  const Option = (props: OptionProps<UserOptionEx, false>) => {
    const { data, label } = props;
    return (
      <components.Option {...props}>
        <div className="rs-opt">
          <div className="rs-opt__text">
            <span className="rs-opt__title">{label}</span>
          </div>
          {data.source && <span className="rs-opt__tag">{data.source}</span>}
        </div>
      </components.Option>
    );
  };

  // ====== Handlers (guardan SOLO título en state y manejan IDs locales)
  const onTreeChange = async (opt: SingleValue<TreeOption>) => {
    if (!opt) {
      setField("categoria", "");
      setField("subcategoria", "");
      setField("articulo", "");
      setField("articuloId", "");
      setCategoriasProps({ artId: null, catId: null, subId: null });
      return;
    }

    const { catTitle, subTitle, artTitle } = opt.meta;

    // Títulos en tu estado global
    setField("categoria", catTitle);
    setField("subcategoria", subTitle);
    setField("articulo", artTitle);
    setCategoriasProps({
      artId: opt.meta.artId ? Number(opt.meta.artId) : null,
      catId: Number(opt.meta.catId),
      subId: Number(opt.meta.subId),
    });
  };

  const disabledCats = submitting || loadingCatalogos;
  return (
    <div className="tf-page">
      <header className="tf-page-header">
        <h1 className="tf-page-title">Crear nuevo ticket de soporte</h1>
        <p className="tf-page-subtitle">
          Radicación técnica de incidentes y requerimientos para el equipo de TI
          y tiendas.
        </p>
      </header>

      <div className="ticket-form">
        {masiva ? (
          <RelacionadorMasiva
            onCancel={() => setMasiva(false)}
            userMail={account?.username ?? ""}
            role={userRole.role}
            currentId={""}
          />
        ) : (
          <>
            <div className="tf-card-header">
              <h2 className="tf-title">Nuevo ticket</h2>
              <div
                className="tf-mode"
                role="group"
                aria-label="Tipo de radicación"
              >
                <button
                  type="button"
                  className="tf-mode__btn is-active"
                  aria-pressed="true"
                >
                  Individual
                </button>
                <button
                  type="button"
                  className="tf-mode__btn"
                  aria-pressed="false"
                  onClick={() => setMasiva(true)}
                >
                  Masivo (.xlsx)
                </button>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const ok = await handleSubmit(
                  e,
                  {
                    art: categoriasProps.artId,
                    catId: categoriasProps.catId,
                    subId: categoriasProps.subId,
                  },
                  activosSeleccionados.map((a) => a.id),
                );
                if (ok) setActivosSeleccionados([]);
              }}
              noValidate
              className="tf-grid"
            >
              {/* ===== 1. Información de la solicitud ===== */}
              <section className="tf-section tf-col-2">
                <h3 className="tf-section__title">
                  1. Información de la solicitud
                </h3>

                <div className="tf-section__grid">
                  <div className="tf-field">
                    <label className="tf-label" htmlFor="fuente">
                      Fuente de solicitud
                    </label>
                    <Select
                      inputId="fuente"
                      options={opcionesFuentes}
                      classNamePrefix="rs"
                      placeholder="Selecciona fuente de solicitud..."
                      value={
                        opcionesFuentes.find((o) => o.value === state.fuente) ??
                        null
                      }
                      onChange={(opt) => setField("fuente", opt?.label ?? "")}
                      isClearable
                    />
                    {errors.fuente && (
                      <small className="error">{errors.fuente}</small>
                    )}
                  </div>

                  <div className="tf-field">
                    <label className="tf-label">Solicitante</label>
                    <Select<UserOptionEx, false>
                      options={combinedOptions}
                      placeholder={
                        loadingWorkers || loadingFranq
                          ? "Cargando opciones…"
                          : "Buscar solicitante…"
                      }
                      value={state.solicitante as UserOptionEx | null}
                      onChange={(opt) => setField("solicitante", opt ?? null)}
                      classNamePrefix="rs"
                      isDisabled={submitting || loadingWorkers || loadingFranq}
                      isLoading={loadingWorkers || loadingFranq}
                      components={{ Option }}
                      noOptionsMessage={() =>
                        usersError || franqError
                          ? "Error cargando opciones"
                          : "Sin coincidencias"
                      }
                      isClearable
                    />
                    {errors.solicitante && (
                      <small className="error">{errors.solicitante}</small>
                    )}
                  </div>

                  <div className="tf-field tf-col-2">
                    <div className="tf-label-row">
                      <label className="tf-label" htmlFor="motivo">
                        Asunto
                      </label>
                      <span className="tf-counter">
                        {state.motivo.length} / 300
                      </span>
                    </div>
                    <input
                      id="motivo"
                      type="text"
                      placeholder="Ingrese el motivo"
                      value={state.motivo}
                      onChange={(e) => setField("motivo", e.target.value)}
                      disabled={submitting}
                      className="tf-input"
                      maxLength={300}
                    />
                    {errors.motivo && (
                      <small className="error">{errors.motivo}</small>
                    )}
                  </div>
                </div>
              </section>

              {/* ===== 2. Asignación y categorización técnica ===== */}
              <section className="tf-section tf-col-2">
                <h3 className="tf-section__title">
                  2. Asignación y categorización técnica
                </h3>

                <div className="tf-section__grid">
                  <div className="tf-field">
                    <label className="tf-label">Resolutor asignado</label>
                    <Select<UserOption, false>
                      options={UseruserOptions}
                      placeholder={
                        loading ? "Cargando usuarios…" : "Buscar resolutor…"
                      }
                      value={state.resolutor}
                      onChange={async (opt) =>
                        setField("resolutor", opt ?? null)
                      }
                      classNamePrefix="rs"
                      isDisabled={submitting || loading}
                      isLoading={loading}
                      filterOption={userFilter as any}
                      components={{ Option: Option as any }}
                      noOptionsMessage={() =>
                        error ? "Error cargando usuarios" : "Sin coincidencias"
                      }
                      isClearable
                    />
                    {errors.resolutor && (
                      <small className="error">{errors.resolutor}</small>
                    )}
                  </div>

                  <div className="tf-field">
                    <label className="tf-label">Categoría</label>
                    <Select<TreeOption, false>
                      classNamePrefix="rs"
                      placeholder={
                        loadingCatalogos
                          ? "Cargando catálogo..."
                          : "Buscar categoría/sub/artículo…"
                      }
                      options={treeOptions}
                      value={treeValue}
                      onChange={onTreeChange}
                      isDisabled={disabledCats}
                      isClearable
                    />
                    {errors.categoria && (
                      <small className="error">{errors.categoria}</small>
                    )}
                  </div>

                  <div className="tf-field tf-col-2">
                    <label className="tf-label">Activos</label>
                    <BuscadorActivo
                      isMulti
                      inputId="nuevo_ticket_activos"
                      value={activosSeleccionados}
                      onChange={setActivosSeleccionados}
                      isDisabled={submitting}
                    />
                  </div>

                  <label className="tf-check tf-col-2">
                    <input
                      type="checkbox"
                      checked={state.cerrar}
                      onChange={(ev) => setField("cerrar", ev.target.checked)}
                      disabled={submitting}
                    />
                    <span>
                      <b>Registrar como ticket cerrado</b>
                      <small>Resolución inmediata en primer contacto.</small>
                    </span>
                  </label>
                </div>
              </section>

              {/* ===== 3. Detalle del incidente ===== */}
              <section className="tf-section tf-col-2">
                <h3 className="tf-section__title">
                  3. Detalle del incidente o solicitud
                </h3>

                <div
                  className={`tf-field ${errors.descripcion ? "has-error" : ""}`}
                >
                  <label className="tf-label">Descripción detallada</label>
                  <div className="rtb-box">
                    <RichTextBase64
                      value={state.descripcion}
                      onChange={(html) => setField("descripcion", html)}
                      placeholder="Describe el problema y pega capturas (Ctrl+V)..."
                    />
                  </div>
                  {errors.descripcion && (
                    <small className="error">{errors.descripcion}</small>
                  )}
                </div>

                <div className="tf-field">
                  <span className="tf-label">
                    Archivos adjuntos y evidencias
                  </span>

                  <label
                    htmlFor="archivo"
                    className={`tf-drop ${arrastrando ? "is-over" : ""} ${submitting ? "is-disabled" : ""}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setArrastrando(true);
                    }}
                    onDragLeave={() => setArrastrando(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setArrastrando(false);
                      if (!submitting) agregarArchivos(e.dataTransfer.files);
                    }}
                  >
                    <span className="tf-drop__icon" aria-hidden="true">
                      ⇪
                    </span>
                    <span>
                      <b>Haz clic para explorar</b> o arrastra archivos aquí
                    </span>
                    <input
                      id="archivo"
                      type="file"
                      multiple
                      className="tf-drop__input"
                      disabled={submitting}
                      onChange={(e) => {
                        agregarArchivos(e.target.files);
                        e.target.value = ""; // permite volver a elegir el mismo archivo
                      }}
                    />
                  </label>

                  {(state.archivo as File[]).length > 0 && (
                    <ul className="tf-files">
                      {(state.archivo as File[]).map((f, i) => (
                        <li key={`${f.name}-${i}`} className="tf-file">
                          <span className="tf-file__icon" aria-hidden="true">
                            📄
                          </span>
                          <span className="tf-file__info">
                            <span className="tf-file__name" title={f.name}>
                              {f.name}
                            </span>
                            <small>{formatBytes(f.size)}</small>
                          </span>
                          <button
                            type="button"
                            className="tf-file__remove"
                            onClick={() => quitarArchivo(i)}
                            disabled={submitting}
                            aria-label={`Quitar ${f.name}`}
                          >
                            ✕
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
              {/* Submit */}
              <div className="tf-actions tf-col-2">
                <button
                  type="submit"
                  disabled={submitting || loadingCatalogos}
                  className="tf-submit"
                >
                  {submitting ? "Creando..." : "+ Crear ticket"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

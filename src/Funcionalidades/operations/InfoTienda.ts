import React from "react";
import type { InternetTiendasService } from "../../Services/InternetTiendas.service";
import type { InfoInternetTienda, InternetTiendas } from "../../Models/Internet";
import type { SociedadesService } from "../../Services/Sociedades.service";



/** Carga un diccionario nombreEmpresa -> NIT, consultando por lotes */
  async function getCompaniesMapByIds(CompaniesSvc: SociedadesService, ids: Array<string | number>,concurrency = 8): Promise<Record<string, string>> {
    const map: Record<string, string> = {};
    if (!CompaniesSvc) return map;

    const unique = Array.from(new Set(ids.map(String).map(s => s.trim()).filter(Boolean)));
    if (unique.length === 0) return map;

    for (let i = 0; i < unique.length; i += concurrency) {
      const slice = unique.slice(i, i + concurrency);

      const results = await Promise.allSettled(
        slice.map(async (rawId) => {
          const idForGet = rawId ? Number(rawId) : rawId;
          const item = await CompaniesSvc.get(String(idForGet));
          return { rawId, item };
        })
      );

      for (const r of results) {
        if (r.status !== "fulfilled") continue;
        const { rawId, item } = r.value as { rawId: string; item: any };

        const nit = item?.Nit
        const nitStr = String(nit ?? "N/A");

        map[rawId] = nitStr;

        const spId = item?.fields?.ID;
        if (spId != null) {
          map[String(spId)] = nitStr;
        }

        const graphId = item?.id;
        if (graphId) {
          map[String(graphId)] = nitStr;
        }
      }
    }

    return map;
  }

  async function getNamesCompaniesMapByIds(CompaniesSvc: SociedadesService, ids: Array<string | number>,
    concurrency = 8
  ): Promise<Record<string, string>> {
    const map: Record<string, string> = {};
    if (!CompaniesSvc) return map;

    const unique = Array.from(new Set(ids.map(String).map(s => s.trim()).filter(Boolean)));
    if (unique.length === 0) return map;

    for (let i = 0; i < unique.length; i += concurrency) {
      const slice = unique.slice(i, i + concurrency);

      const results = await Promise.allSettled(
        slice.map(async (rawId) => {
          const idForGet = rawId ? Number(rawId) : rawId;
          const item = await CompaniesSvc.get(String(idForGet));
          return { rawId, item };
        })
      );

      for (const r of results) {
        if (r.status !== "fulfilled") continue;
        const { rawId, item } = r.value as { rawId: string; item: any };

        const nit = item?.Title
        const nitStr = String(nit ?? "N/A");

        map[rawId] = nitStr;

        const spId = item?.fields?.ID;
        if (spId != null) {
          map[String(spId)] = nitStr;
        }

        const graphId = item?.id;
        if (graphId) {
          map[String(graphId)] = nitStr;
        }
      }
    }

    return map;
  }

export function useInfoInternetTiendas(InfoInternetSvc: InternetTiendasService, CompaniesSvc: SociedadesService) {
  const [allRows, setAllRows] = React.useState<InfoInternetTienda[]>([]);
const [ciudad, setCiudad] = React.useState("");
const [operador, setOperador] = React.useState("");
const [comparte, setComparte] = React.useState("");
const [pageIndex, setPageIndex] = React.useState(1);
const [pageSize, setPageSize] = React.useState(15);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");

  const norm = React.useCallback((s: unknown) => {return String(s ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");}, []);
const rows = React.useMemo(() => {
  const q = norm(query);
  return allRows.filter((r) =>
    (q.length < 2 ||
      norm(r.Tienda).includes(q) ||
      norm(r.Correo).includes(q) ||
      norm(r.Identificador).includes(q)) &&
    (!ciudad || r.Ciudad === ciudad) &&
    (!operador || r.Proveedor === operador) &&
    (!comparte || r.Comparte === comparte)
  );
}, [allRows, query, ciudad, operador, comparte, norm]);

  const buildFilter = React.useCallback(() => {
    return { top: 5000 };
  }, []);

  const loadQuery = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items: InternetTiendas[] = await InfoInternetSvc.getAll(buildFilter());
      const companyNames = items.map((r) => r.Compa_x00f1__x00ed_a ?? "");
      const companiesMap = await getCompaniesMapByIds(CompaniesSvc, companyNames);
      const companiesName = await getNamesCompaniesMapByIds(CompaniesSvc, companyNames);

      const view: InfoInternetTienda[] = items.map((r) => ({
        ID: r.ID,
        Ciudad: r.Title ?? "N/A",
        CentroComercial: r.Centro_x0020_Comercial ?? "N/A",
        Tienda: r.Tienda ?? "N/A",
        Correo: r.CORREO ?? "N/A",
        Proveedor: r.PROVEEDOR ?? "N/A",
        Identificador: r.IDENTIFICADOR ?? "N/A",
        Comparte: r.SERVICIO_x0020_COMPARTIDO ?? "N/A",
        Direccion: r.DIRECCI_x00d3_N ?? "N/A",
        Local: r.Local ?? "N/A",
        Nota: r.Nota ?? "N/A",
      
        Nit: companiesMap[(r.Compa_x00f1__x00ed_a ?? "").trim()] ?? "N/A",
        Sociedad: companiesName[(r.Compa_x00f1__x00ed_a ?? "").trim()] ?? "N/A",
      }));

      setAllRows(view);
    
    } catch (e: any) {
      setError(e?.message ?? "Error cargando tiendas");
      setAllRows([]);
    
    } finally {
      setLoading(false);
    }
  }, [InfoInternetSvc, CompaniesSvc, buildFilter, ]);

  // Re-filtra cuando cambie el query (sin llamar al servidor)
  // Opciones de los selects
  const unicos = (vals: string[]) =>
    [...new Set(vals.filter((v) => v && v !== "N/A"))].sort((a, b) => a.localeCompare(b));

  const opciones = React.useMemo(() => ({
    ciudades: unicos(allRows.map((r) => r.Ciudad)),
    operadores: unicos(allRows.map((r) => r.Proveedor)),
    comparte: unicos(allRows.map((r) => r.Comparte)),
  }), [allRows]);

  // Paginación
  React.useEffect(() => { setPageIndex(1); }, [query, ciudad, operador, comparte, pageSize]);

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageRows = rows.slice((pageIndex - 1) * pageSize, pageIndex * pageSize);
  const rangeStart = total === 0 ? 0 : (pageIndex - 1) * pageSize + 1;
  const rangeEnd = Math.min(pageIndex * pageSize, total);

  // Limpiar filtros
  const limpiar = React.useCallback(() => {
    setQuery(""); setCiudad(""); setOperador(""); setComparte("");
  }, []);

return {
  rows, pageRows, allRows, loading, error, query,
  setQuery, loadQuery, limpiar,
  ciudad, setCiudad, operador, setOperador, comparte, setComparte,
  opciones,
  pageIndex, setPageIndex, pageSize, setPageSize,
  total, totalPages, rangeStart, rangeEnd,
};
}

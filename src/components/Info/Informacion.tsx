import * as React from "react";
import StoreInfoPanel from "./InfoTienda/InfoTienda";
import "./Info.css";
import InfoProveedores from "./InfoProveedores/InfoProveedores";
import { useGraphServices } from "../../graph/GrapServicesContext";
import { useInfoInternetTiendas } from "../../Funcionalidades/operations/InfoTienda";
import { Store, Router } from "lucide-react";

export default function InfoPage() {
  const [orden, setOrden] = React.useState("tiendas");

  const { InternetTiendas, Sociedades } = useGraphServices();
  const tiendas = useInfoInternetTiendas(InternetTiendas, Sociedades);

  React.useEffect(() => {
    tiendas.loadQuery();
  }, []);

  return (
    <div className="Info-page">
      <header className="info-header">
        <div className="info-header__text">
          <nav className="info-breadcrumb" aria-label="Ruta">
            <span>Solvi</span> › <span>Información</span> ›{" "}
            <strong>
              {orden === "tiendas"
                ? "Tiendas y conectividad"
                : "Proveedores de internet"}
            </strong>
          </nav>
          <h2 className="info-header__title">Información operativa</h2>
          <p className="info-header__desc">
            Directorio centralizado de puntos de venta retail, franquicias y
            enlaces de telecomunicaciones para soporte en sitio y escalamientos
            técnicos.
          </p>
        </div>
      </header>
      <div className="info-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          className={`info-tab ${orden === "tiendas" ? "is-active" : ""}`}
          aria-selected={orden === "tiendas"}
          onClick={() => setOrden("tiendas")}
        >
          <Store size={16} /> Tiendas y puntos de venta
          <span className="info-tab__badge">
            {tiendas.allRows.length} sedes activas
          </span>
        </button>
        <button
          type="button"
          role="tab"
          className={`info-tab ${orden === "proveedores" ? "is-active" : ""}`}
          aria-selected={orden === "proveedores"}
          onClick={() => setOrden("proveedores")}
        >
          <Router size={16} /> Proveedores de internet
        </button>
      </div>

      {orden === "tiendas" ? (
        <StoreInfoPanel {...tiendas} />
      ) : (
        <InfoProveedores />
      )}
    </div>
  );
}

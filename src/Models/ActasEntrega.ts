export type ActasEntrega = {
  Id?: string;
  Title: string; //Correo (usuario que entrega)
  Id_caso: string;
  Tecnico_x0028_Queentrega_x0029_: string; //Tecnico (usuario que entrega)
  Persona_x0028_Quienrecibe_x0029_?: string; //Persona (usuario que recibe)
  Correo_x0028_QuienRecibe_x0029_: string; //Correo (usuario que recibe)
  Fecha?: string;
  Estado: string;
  Cedula: string;
  Equipos?: string;
};

export type TipoUsuario =
  | "Usuario administrativo"
  | "Usuario de diseño"
  | "Tienda";

export type FormStateActa = {
  numeroTicket: string;
  persona: string;
  sedeDestino: string;
  correo: string;
  cedula: string;
  enviarEquipos: string;
  tipoUsuario: TipoUsuario | "";
  tipoComputador?: "Portátil" | "Escritorio" | "";
  entregas: Record<string, boolean>;
  detalles: Record<string, DetalleEntrega>;
};

export type Propiedad = "Alquilado" | "Propio";

export type DetalleEntrega = {
  Elemento: string;
  Detalle: string;
  Marca: string;
  Referencia: string;
  Serial: string;
  Propiedad: Propiedad | "";
  Proveedor: string;
  Prueba: string;
  codigoInventario: string; //Se puede usar el mismo que el serial del equipo
};

export type CamposPayload = {
  SedeDestino: string;
  NombreRecibe: string;
  CorreoRecibe: string;
  NombreEntrega: string;
  CorreoEntrega: string;
  IdCaso: number;
  SedeOrigen: "TI";
  ID: string; // ticket
  Enviar: string; // "Sí" | "No"
  Portatil: boolean;
  Franquicia: "EDM" | "MV" | "DH" | "MG" | "EDM"; // default EDM
  // Slots 1..12
  [k: `Marca_${number}`]: string;
  [k: `Referencia_${number}`]: string;
  [k: `Serial_${number}`]: string;
  [k: `Descripcion_${number}`]: string;
  [k: `Proveedor_${number}`]: string;
  [k: `Prueba_${number}`]: string;
};

export type FormActaStateErrors = Partial<Record<keyof FormStateActa, string>>;

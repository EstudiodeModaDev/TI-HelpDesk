import { supabase } from "./Supabase.service";

export type ItemSnipe = { codigo?: string; serial?: string };
export type ActivoSnipe = {
  id: number;
  placa: string;
  serial: string;
  nombre?: string;
  marca: string;
  modelo: string;
  categoria: string;
  estado?: string;
  compra: string | null;
  garantiaMeses: string | number | null;
  garantiaVence: string | null;
  finVida: string | null;
  asignadoDesde: string | null;
  ubicacion: string | null;
  url: string;
};
export type RespSnipe = {
  ok: boolean;
  errores?: string[];
  activo?: any;
  activos?: ActivoSnipe[];
  resultados?: any[];
};

export async function snipeIT(
  modo: "buscar" | "validar" | "asignar" | "activos",
  body: { correo?: string; items?: ItemSnipe[]; nota?: string },
) {
  const { data, error } = await supabase.functions.invoke<RespSnipe>(
    "snipeit-asignar",
    { body: { modo, ...body } },
  );
  if (error) throw new Error("No se pudo conectar con Snipe-IT");
  return data!;
}

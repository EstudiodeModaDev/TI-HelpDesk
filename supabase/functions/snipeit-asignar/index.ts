import "@supabase/functions-js/edge-runtime.d.ts";
const SNIPE_URL = Deno.env.get("SNIPEIT_URL")!;
const SNIPE_TOKEN = Deno.env.get("SNIPEIT_API_TOKEN")!;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

async function snipe(path: string, init: RequestInit = {}) {
  const res = await fetch(`${SNIPE_URL}/api/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${SNIPE_TOKEN}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
  });
  return res.json();
}

async function buscarActivo(codigo?: string, serial?: string) {
  if (codigo) {
    const r = await snipe(`/hardware/bytag/${encodeURIComponent(codigo)}`);
    if (!r?.id) return { error: `placa ${codigo} no existe en Snipe-IT` };
    if (
      serial &&
      (r.serial ?? "").trim().toUpperCase() !== serial.trim().toUpperCase()
    )
      return {
        error: `el serial ${serial} no corresponde a la placa ${codigo} (en Snipe-IT es ${r.serial})`,
      };
    return { activo: r };
  }
  if (serial) {
    const r = await snipe(`/hardware/byserial/${encodeURIComponent(serial)}`);
    if (r?.rows?.length) return { activo: r.rows[0] };
  }
  return { error: `serial ${serial} no existe en Snipe-IT` };
}

async function buscarUsuario(correo: string) {
  const r = await snipe(`/users?search=${encodeURIComponent(correo)}&limit=50`);
  return (
    r?.rows?.find(
      (u: any) => (u.email ?? "").toLowerCase() === correo.toLowerCase(),
    ) ?? null
  );
}
async function adjuntarArchivo(
  id: number,
  base64: string,
  nombre: string,
  nota?: string,
) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const form = new FormData();
  form.append("file[]", new Blob([bytes], { type: "application/pdf" }), nombre);
  if (nota) form.append("notes", nota);
  const res = await fetch(`${SNIPE_URL}/api/v1/hardware/${id}/files`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SNIPE_TOKEN}`,
      Accept: "application/json",
    },
    body: form,
  });
  return res.json();
}

const resumen = (a: any) => ({
  id: a.id,
  placa: a.asset_tag,
  serial: a.serial,
  marca: a.manufacturer?.name,
  modelo: a.model?.name,
  categoria: a.category?.name,
  estado: a.status_label?.name,
  asignadoA: a.assigned_to?.name ?? null,
});

const detalle = (a: any) => ({
  ...resumen(a),
  nombre: a.name,
  compra: a.purchase_date?.date ?? null,
  garantiaMeses: a.warranty_months ?? null,
  garantiaVence: a.warranty_expires?.date ?? null,
  finVida: a.asset_eol_date?.date ?? null,
  asignadoDesde: a.last_checkout?.datetime ?? null,
  ubicacion: a.location?.name ?? null,
  url: `${SNIPE_URL}/hardware/${a.id}`,
});

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    // items: [{ codigo, serial }]
    const {
      modo,
      correo,
      items = [],
      nota,
      archivo,
      nombreArchivo,
    } = await req.json();

    if (modo === "buscar") {
      const b = await buscarActivo(items[0]?.codigo, items[0]?.serial);
      return b.activo
        ? json({ ok: true, activo: resumen(b.activo) })
        : json({ ok: false, errores: [b.error] });
    }
    if (modo === "activos") {
      const u = await buscarUsuario(correo ?? "");
      if (!u)
        return json({
          ok: false,
          errores: [`El usuario ${correo} no existe en Snipe-IT`],
        });
      const r = await snipe(`/users/${u.id}/assets`);
      if (!Array.isArray(r?.rows))
        return json({
          ok: false,
          errores: [
            `Snipe-IT no devolvió los activos: ${JSON.stringify(r?.messages ?? r)}`,
          ],
        });
      return json({ ok: true, activos: r.rows.map(detalle) });
    }

    if (modo === "adjuntar") {
      if (req.headers.get("x-flow-secret") !== Deno.env.get("FLOW_SECRET"))
        return json({ ok: false, errores: ["No autorizado"] }, 401);
      if (!archivo)
        return json({ ok: false, errores: ["Falta el archivo"] }, 400);
      const lista =
        typeof items === "string" ? JSON.parse(items || "[]") : items;

      const limpio = (v?: string) =>
        v && v.trim() && v.trim() !== "-------" ? v.trim() : undefined;
      const resultados = [];
      for (const it of lista) {
        const codigo = limpio(it.codigo);
        const serial = limpio(it.serial);
        if (!codigo && !serial) continue;
        const b = await buscarActivo(codigo, serial);
        if (!b.activo) {
          resultados.push({ ref: codigo || serial, estado: b.error });
          continue;
        }
        const r = await adjuntarArchivo(
          b.activo.id,
          archivo,
          nombreArchivo ?? "Acta.pdf",
          nota,
        );
        resultados.push({
          placa: b.activo.asset_tag,
          estado: r.status === "success" ? "adjuntado" : r.messages,
        });
      }
      return json({ ok: true, resultados });
    }
    const usuario = await buscarUsuario(correo ?? "");
    if (!usuario)
      return json({
        ok: false,
        errores: [`El usuario ${correo} no existe en Snipe-IT`],
      });

    const errores: string[] = [];
    const activos: any[] = [];
    if (!items.length)
      return json({
        ok: false,
        errores: ["No hay equipos con placa o serial para validar"],
      });
    for (const it of items) {
      const ref = it.codigo || it.serial;
      const b = await buscarActivo(it.codigo, it.serial);
      if (!b.activo) {
        errores.push(`${ref}: ${b.error}`);
        continue;
      }
      const a = b.activo;

      const asignado = a.assigned_to?.id;
      if (asignado && asignado !== usuario.id) {
        errores.push(`${ref}: ya está asignado a ${a.assigned_to.name}`);
        continue;
      }
      if (!asignado && !a.user_can_checkout) {
        errores.push(`${ref}: no disponible (${a.status_label?.name})`);
        continue;
      }
      activos.push(a);
    }
    if (errores.length) return json({ ok: false, errores });
    if (modo === "validar") return json({ ok: true });

    if (modo === "asignar") {
      const resultados = [];
      for (const a of activos) {
        if (a.assigned_to?.id === usuario.id) {
          resultados.push({ placa: a.asset_tag, estado: "ya asignado" });
          continue;
        }
        const r = await snipe(`/hardware/${a.id}/checkout`, {
          method: "POST",
          body: JSON.stringify({
            checkout_to_type: "user",
            assigned_user: usuario.id,
            note: nota ?? "Acta de entrega Solvi",
          }),
        });
        resultados.push({
          placa: a.asset_tag,
          estado: r.status === "success" ? "asignado" : r.messages,
        });
      }
      return json({ ok: true, resultados });
    }

    return json({ ok: false, errores: ["modo inválido"] }, 400);
  } catch (e) {
    return json({ ok: false, errores: [String(e)] }, 500);
  }
});

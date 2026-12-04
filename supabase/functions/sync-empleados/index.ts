// supabase/functions/sync-empleados/index.ts
//
// Lee la hoja de Google Sheets configurada y sincroniza colaboradores,
// áreas y departamentos en la base de datos. Diseñada para que, el día
// que se reemplace por una integración con Odoo, solo haya que cambiar
// la parte que "trae los datos de la fuente" (más abajo, sección 1) —
// la parte que los guarda (sección 2) se queda igual.

import { createClient } from "npm:@supabase/supabase-js@2";
import { GoogleAuth } from "npm:google-auth-library@9";

const SHEET_ID = Deno.env.get("SHEET_ID")!;
const SHEET_TAB = Deno.env.get("SHEET_TAB")!;
const GOOGLE_SERVICE_ACCOUNT_JSON_B64 = Deno.env.get("GOOGLE_SERVICE_ACCOUNT_JSON_B64")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Permite llamarla desde la plataforma (navegador), además de la terminal.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};
const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" };

type FilaFuente = {
  origenId: string; // número de fila en la hoja (identificador único de esta fuente)
  nombre: string;
  puesto: string;
  email: string;
  departamento: string;
  empresa: string;
};

// ------------------------------------------------------------------
// 1. TRAER LOS DATOS DE LA FUENTE (hoy: Google Sheets)
// ------------------------------------------------------------------
async function leerDesdeGoogleSheets(): Promise<FilaFuente[]> {
  const credentials = JSON.parse(atob(GOOGLE_SERVICE_ACCOUNT_JSON_B64));
  const auth = new GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  });
  const client = await auth.getClient();
  const token = await client.getAccessToken();

  const range = encodeURIComponent(`${SHEET_TAB}!A:E`);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${range}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token.token}` },
  });
  if (!res.ok) {
    throw new Error(`Error leyendo Google Sheets: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  const filas: string[][] = data.values ?? [];
  const [, ...datos] = filas; // saltamos el encabezado

  return datos
    .map((fila, i) => ({
      origenId: String(i + 2), // +2 porque la fila 1 es encabezado y las hojas empiezan en 1
      nombre: (fila[0] ?? "").trim(),
      puesto: (fila[1] ?? "").trim(),
      email: (fila[2] ?? "").trim(),
      departamento: (fila[3] ?? "").trim(),
      empresa: (fila[4] ?? "").trim(),
    }))
    .filter((f) => f.nombre); // ignora filas vacías
}

// ------------------------------------------------------------------
// 2. GUARDARLOS EN NUESTRAS TABLAS (no depende de la fuente)
// ------------------------------------------------------------------
// Cada persona se identifica por su correo o, si no tiene, por su nombre.
// Antes se usaba el número de fila, y al ordenar o recortar la hoja se
// duplicaban personas. Quien ya no está en la hoja queda inactivo (no se borra).

// Mayúsculas, sin acentos, sin puntos ni espacios de más.
function normalizar(texto: string) {
  return texto
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/\./g, " ").replace(/\s+/g, " ").trim().toUpperCase();
}
function claveDe(email: string | null, nombre: string) {
  const correo = (email ?? "").trim().toLowerCase();
  return correo ? `correo:${correo}` : `nombre:${normalizar(nombre)}`;
}

async function sincronizar(filas: FilaFuente[], origen: string) {
  const resultado = {
    creados: 0, actualizados: 0, desactivados: 0, omitidos: 0,
    repetidosEnHoja: 0, errores: [] as string[],
  };
  const cacheAreas = new Map<string, string>();
  const cacheDepartamentos = new Map<string, string>();

  // Empresas: se comparan sin puntos ni mayúsculas ("AC." = "AC").
  const { data: empresas, error: errEmpresas } = await supabase.from("empresas").select("id, nombre");
  if (errEmpresas) throw errEmpresas;
  const empresaPorNombre = new Map((empresas ?? []).map((e) => [normalizar(e.nombre), e.id as string]));

  // Colaboradores actuales de esta fuente, agrupados por clave.
  const { data: actuales, error: errActuales } = await supabase
    .from("colaboradores").select("id, nombre, email").eq("origen", origen);
  if (errActuales) throw errActuales;
  const porClave = new Map<string, string>();
  for (const c of actuales ?? []) {
    const clave = claveDe(c.email, c.nombre);
    if (!porClave.has(clave)) porClave.set(clave, c.id);
    // También por nombre, para encontrar a quien antes no tenía correo.
    const claveNombre = `nombre:${normalizar(c.nombre)}`;
    if (!porClave.has(claveNombre)) porClave.set(claveNombre, c.id);
  }

  const vistos = new Set<string>();
  const clavesHoja = new Set<string>();

  for (const fila of filas) {
    try {
      const clave = claveDe(fila.email, fila.nombre);
      if (clavesHoja.has(clave)) {
        resultado.repetidosEnHoja++;
        resultado.errores.push(`Fila ${fila.origenId}: ${fila.nombre} está repetido en la hoja, se tomó solo una vez.`);
        continue;
      }
      clavesHoja.add(clave);

      const empresaId = empresaPorNombre.get(normalizar(fila.empresa));
      if (!empresaId) {
        resultado.omitidos++;
        resultado.errores.push(`Fila ${fila.origenId}: empresa "${fila.empresa}" no existe, se omitió.`);
        continue;
      }

      // --- área y departamento (mismo nombre que la columna "Área" de la hoja) ---
      let departamentoId: string | null = null;
      if (fila.departamento) {
        const claveArea = `${empresaId}::${normalizar(fila.departamento)}`;
        let areaId = cacheAreas.get(claveArea);
        if (!areaId) {
          const { data: areaExistente } = await supabase
            .from("areas").select("id").eq("empresa_id", empresaId)
            .ilike("nombre", fila.departamento).limit(1).maybeSingle();
          if (areaExistente) {
            areaId = areaExistente.id;
          } else {
            const { data: areaNueva, error } = await supabase
              .from("areas").insert({ empresa_id: empresaId, nombre: fila.departamento })
              .select("id").single();
            if (error) throw error;
            areaId = areaNueva.id;
          }
          cacheAreas.set(claveArea, areaId!);
        }
        const claveDepto = `${areaId}::${normalizar(fila.departamento)}`;
        departamentoId = cacheDepartamentos.get(claveDepto) ?? null;
        if (!departamentoId) {
          const { data: deptoExistente } = await supabase
            .from("departamentos").select("id").eq("area_id", areaId)
            .ilike("nombre", fila.departamento).limit(1).maybeSingle();
          if (deptoExistente) {
            departamentoId = deptoExistente.id;
          } else {
            const { data: deptoNuevo, error } = await supabase
              .from("departamentos").insert({ empresa_id: empresaId, area_id: areaId, nombre: fila.departamento })
              .select("id").single();
            if (error) throw error;
            departamentoId = deptoNuevo.id;
          }
          cacheDepartamentos.set(claveDepto, departamentoId!);
        }
      }

      const payload = {
        empresa_id: empresaId,
        departamento_id: departamentoId,
        nombre: fila.nombre,
        email: fila.email || null,
        puesto: fila.puesto || null,
        activo: true,
        origen,
        origen_id: clave,
      };

      const existenteId = porClave.get(clave) ?? porClave.get(`nombre:${normalizar(fila.nombre)}`);
      if (existenteId && !vistos.has(existenteId)) {
        const { error } = await supabase.from("colaboradores").update(payload).eq("id", existenteId);
        if (error) throw error;
        vistos.add(existenteId);
        resultado.actualizados++;
      } else {
        const { data: nuevo, error } = await supabase.from("colaboradores").insert(payload).select("id").single();
        if (error) throw error;
        vistos.add(nuevo.id);
        resultado.creados++;
      }
    } catch (err) {
      resultado.omitidos++;
      resultado.errores.push(`Fila ${fila.origenId}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // Quien ya no está en la hoja (o estaba duplicado) queda inactivo, sin borrarse.
  const sobrantes = (actuales ?? []).map((c) => c.id).filter((id) => !vistos.has(id));
  if (filas.length > 0 && sobrantes.length > 0) {
    const { error } = await supabase.from("colaboradores").update({ activo: false }).in("id", sobrantes);
    if (error) throw error;
    resultado.desactivados = sobrantes.length;
  }

  return resultado;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const authHeader = req.headers.get("Authorization") ?? "";
  const jwt = authHeader.replace("Bearer ", "");
  const anonClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!);
  const { data: { user } } = await anonClient.auth.getUser(jwt);
  if (!user) {
    return new Response(JSON.stringify({ ok: false, error: "No autorizado" }), { status: 401, headers: jsonHeaders });
  }
  const { data: perfil } = await supabase.from("usuarios").select("rol").eq("id", user.id).maybeSingle();
  if (!perfil || perfil.rol !== "Administrador") {
    return new Response(JSON.stringify({ ok: false, error: "No autorizado" }), { status: 403, headers: jsonHeaders });
  }
  try {
    const filas = await leerDesdeGoogleSheets();
    const resultado = await sincronizar(filas, "google_sheets");
    return new Response(JSON.stringify({ ok: true, total: filas.length, ...resultado }, null, 2), {
      headers: jsonHeaders,
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err instanceof Error ? err.message : String(err) }, null, 2),
      { status: 500, headers: jsonHeaders }
    );
  }
});
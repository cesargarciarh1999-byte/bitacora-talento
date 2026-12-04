// supabase/functions/respaldo/index.ts
//
// Respaldo de todas las tablas de la plataforma en un archivo JSON.
//
// POST  con encabezado x-respaldo-token  -> guarda el respaldo en el bucket privado "respaldos"
//                                          (lo usa la tarea semanal de pg_cron). Conserva las últimas 12 copias.
// GET   con la sesión de un Administrador -> devuelve el respaldo para descargarlo desde la plataforma.

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const BUCKET = "respaldos";
const COPIAS_A_CONSERVAR = 12;
const POR_PAGINA = 1000;

const TABLAS = [
  "empresas",
  "areas",
  "departamentos",
  "colaboradores",
  "usuarios",
  "usuario_empresas",
  "encuestas",
  "preguntas",
  "envios",
  "respuestas",
  "plantillas",
  "acciones_recomendadas",
  "pulsos",
  "riesgo_factores",
  "solicitudes_apoyo",
];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-respaldo-token",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

async function leerTabla(tabla: string) {
  const filas: unknown[] = [];
  for (let desde = 0; ; desde += POR_PAGINA) {
    const { data, error } = await supabase.from(tabla).select("*").range(desde, desde + POR_PAGINA - 1);
    if (error) throw new Error(`${tabla}: ${error.message}`);
    filas.push(...(data ?? []));
    if (!data || data.length < POR_PAGINA) break;
  }
  return filas;
}

async function armarRespaldo() {
  const tablas: Record<string, unknown[]> = {};
  const conteo: Record<string, number> = {};
  for (const t of TABLAS) {
    tablas[t] = await leerTabla(t);
    conteo[t] = tablas[t].length;
  }
  return { generado_en: new Date().toISOString(), proyecto: "bitacora-talento", conteo, tablas };
}

function fechaMexico() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" });
}

async function guardarEnBucket() {
  const respaldo = await armarRespaldo();
  const nombre = `respaldo-${fechaMexico()}.json`;
  const contenido = new Blob([JSON.stringify(respaldo)], { type: "application/json" });
  const { error } = await supabase.storage.from(BUCKET).upload(nombre, contenido, { contentType: "application/json", upsert: true });
  if (error) throw new Error(`No se pudo guardar el respaldo: ${error.message}`);

  // Conserva solo las copias más recientes.
  const { data: archivos } = await supabase.storage.from(BUCKET).list("", { limit: 1000, sortBy: { column: "name", order: "desc" } });
  const viejos = (archivos ?? []).filter((a) => a.name.startsWith("respaldo-")).slice(COPIAS_A_CONSERVAR).map((a) => a.name);
  if (viejos.length) await supabase.storage.from(BUCKET).remove(viejos);

  return { archivo: nombre, conteo: respaldo.conteo, eliminados: viejos.length };
}

async function esAdministrador(req: Request) {
  const jwt = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  if (!jwt) return false;
  const { data: { user } } = await supabase.auth.getUser(jwt);
  if (!user) return false;
  const { data: perfil } = await supabase.from("usuarios").select("rol").eq("id", user.id).maybeSingle();
  return perfil?.rol === "Administrador";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    if (req.method === "POST") {
      const token = req.headers.get("x-respaldo-token") ?? "";
      const { data: valido } = await supabase.rpc("validar_token_respaldo", { p_token: token });
      if (!valido) return json({ ok: false, error: "No autorizado" }, 401);
      const resultado = await guardarEnBucket();
      return json({ ok: true, ...resultado });
    }

    if (req.method === "GET") {
      if (!(await esAdministrador(req))) return json({ ok: false, error: "No autorizado" }, 403);
      const respaldo = await armarRespaldo();
      const { data: archivos } = await supabase.storage.from(BUCKET).list("", { limit: 1, sortBy: { column: "name", order: "desc" } });
      return json({ ok: true, ultimo_automatico: archivos?.[0]?.name ?? null, respaldo });
    }

    return json({ ok: false, error: "Método no soportado" }, 405);
  } catch (err) {
    return json({ ok: false, error: err instanceof Error ? err.message : String(err) }, 500);
  }
});

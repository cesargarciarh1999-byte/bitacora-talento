// supabase/functions/responder-encuesta/index.ts
//
// GET  ?token=XXX   -> devuelve la encuesta y sus preguntas si el enlace es válido
// POST { token, respuestas: [{ pregunta_id, valor }] } -> guarda las respuestas

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    if (req.method === "GET") {
      const token = new URL(req.url).searchParams.get("token");
      if (!token) return json({ ok: false, error: "Falta el token" }, 400);

      const { data: envio, error: envioError } = await supabase
        .from("envios")
        .select("id, estado, fecha_limite, encuesta_id, encuestas(titulo, descripcion, anonima)")
        .eq("token", token)
        .maybeSingle();

      if (envioError || !envio) return json({ ok: false, error: "Enlace no válido" }, 404);
      if (envio.fecha_limite && new Date(envio.fecha_limite) < new Date()) {
        return json({ ok: false, error: "Este enlace ya venció" }, 410);
      }
      if (!envio.encuestas.anonima && envio.estado === "Completada") {
        return json({ ok: false, error: "Esta evaluación ya fue respondida" }, 410);
      }

      const { data: preguntas, error: preguntasError } = await supabase
        .from("preguntas")
        .select("id, texto, tipo_respuesta, dimension, opciones, orden")
        .eq("encuesta_id", envio.encuesta_id)
        .order("orden");

      if (preguntasError) return json({ ok: false, error: preguntasError.message }, 500);

      return json({
        ok: true,
        encuesta: {
          titulo: envio.encuestas.titulo,
          descripcion: envio.encuestas.descripcion,
          anonima: envio.encuestas.anonima,
        },
        preguntas,
      });
    }

    if (req.method === "POST") {
      const body = await req.json();
      const { token, respuestas } = body;
      if (!token || !Array.isArray(respuestas)) {
        return json({ ok: false, error: "Datos incompletos" }, 400);
      }

      const { data: envio, error: envioError } = await supabase
        .from("envios")
        .select("id, empresa_id, encuesta_id, estado, fecha_limite, encuestas(anonima)")
        .eq("token", token)
        .maybeSingle();

      if (envioError || !envio) return json({ ok: false, error: "Enlace no válido" }, 404);
      if (envio.fecha_limite && new Date(envio.fecha_limite) < new Date()) {
        return json({ ok: false, error: "Este enlace ya venció" }, 410);
      }
      if (!envio.encuestas.anonima && envio.estado === "Completada") {
        return json({ ok: false, error: "Esta evaluación ya fue respondida" }, 410);
      }

      const { data: preguntasValidas, error: preguntasError } = await supabase
      .from("preguntas")
      .select("id")
      .eq("encuesta_id", envio.encuesta_id);

    if (preguntasError) return json({ ok: false, error: preguntasError.message }, 500);

    const idsValidos = new Set((preguntasValidas ?? []).map((p) => p.id));
    const todasValidas = respuestas.every((r: { pregunta_id: string }) => idsValidos.has(r.pregunta_id));
    if (!todasValidas) {
      return json({ ok: false, error: "Alguna de las preguntas no corresponde a esta encuesta" }, 400);
    }
      const grupo = crypto.randomUUID();
      const filas = respuestas.map((r: { pregunta_id: string; valor: string | number }) => ({
        empresa_id: envio.empresa_id,
        envio_id: envio.id,
        pregunta_id: r.pregunta_id,
        valor: String(r.valor),
        respuesta_grupo: grupo,
      }));

      const { error: insertError } = await supabase.from("respuestas").insert(filas);
      if (insertError) return json({ ok: false, error: insertError.message }, 500);

      if (!envio.encuestas.anonima) {
        await supabase.from("envios").update({ estado: "Completada" }).eq("id", envio.id);
      }

      return json({ ok: true });
    }

    return json({ ok: false, error: "Método no soportado" }, 405);
  } catch (err) {
    return json({ ok: false, error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
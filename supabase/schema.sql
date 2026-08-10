-- ============================================================
-- Bitácora de Talento — esquema inicial (v1)
-- Pensado para pegarse directo en el SQL editor de Supabase.
-- Usa pgcrypto (activo por defecto en Supabase) para gen_random_uuid().
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- 1. EMPRESAS — raíz de todo (multi-empresa desde el día 1)
-- ------------------------------------------------------------
create table empresas (
  id          uuid primary key default gen_random_uuid(),
  nombre      text not null,
  creado_en   timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 2. USUARIOS — administradores. Vive 1:1 con auth.users de Supabase.
-- ------------------------------------------------------------
create table usuarios (
  id          uuid primary key references auth.users(id) on delete cascade,
  empresa_id  uuid not null references empresas(id) on delete cascade,
  nombre      text,
  email       text unique not null,
  rol         text not null default 'Administrador' check (rol in ('Administrador')),
  creado_en   timestamptz not null default now()
);

-- Devuelve la empresa del usuario autenticado — usada por las políticas RLS.
create or replace function auth_empresa_id() returns uuid as $$
  select empresa_id from usuarios where id = auth.uid();
$$ language sql stable;

-- ------------------------------------------------------------
-- 3. ÁREAS y DEPARTAMENTOS
-- ------------------------------------------------------------
create table areas (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references empresas(id) on delete cascade,
  nombre      text not null
);

create table departamentos (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references empresas(id) on delete cascade,
  area_id     uuid not null references areas(id) on delete cascade,
  nombre      text not null
);

-- ------------------------------------------------------------
-- 4. COLABORADORES
-- ------------------------------------------------------------
create table colaboradores (
  id                uuid primary key default gen_random_uuid(),
  empresa_id        uuid not null references empresas(id) on delete cascade,
  departamento_id   uuid references departamentos(id) on delete set null,
  nombre            text not null,
  email             text,
  telefono          text,
  potencial         numeric(3,1) check (potencial between 0 and 10),
  activo            boolean not null default true,
  creado_en         timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 5. ENCUESTAS y PREGUNTAS — plantillas (desempeño, clima, otro)
-- ------------------------------------------------------------
create table encuestas (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references empresas(id) on delete cascade,
  titulo        text not null,
  tipo          text not null check (tipo in ('Evaluación de desempeño','Clima laboral','Otro')),
  descripcion   text,
  anonima       boolean not null default false,
  creado_por    uuid references usuarios(id),
  creado_en     timestamptz not null default now()
);

create table preguntas (
  id              uuid primary key default gen_random_uuid(),
  empresa_id      uuid not null references empresas(id) on delete cascade,
  encuesta_id     uuid not null references encuestas(id) on delete cascade,
  texto           text not null,
  tipo_respuesta  text not null check (tipo_respuesta in ('Likert 5 puntos','Escala 1-10','Opción múltiple','Texto abierto','Sí/No')),
  opciones        jsonb,          -- ej. ["Excelente","Bueno","Regular","Malo"] cuando tipo_respuesta = 'Opción múltiple'
  dimension       text,           -- ej. 'Liderazgo', 'Comunicación'... (null si no aplica)
  orden           integer not null default 0
);

-- ------------------------------------------------------------
-- 6. ENVÍOS y RESPUESTAS
-- ------------------------------------------------------------
create table envios (
  id                uuid primary key default gen_random_uuid(),
  empresa_id        uuid not null references empresas(id) on delete cascade,
  encuesta_id       uuid not null references encuestas(id) on delete cascade,
  colaborador_id    uuid references colaboradores(id) on delete set null, -- null = envío anónimo/masivo
  tipo_evaluacion   text check (tipo_evaluacion in ('Autoevaluación','Jefe-colaborador','360°')),
  token             text not null unique default encode(gen_random_bytes(16), 'hex'), -- para el enlace compartible
  estado            text not null default 'Pendiente' check (estado in ('Pendiente','Completada','Vencida')),
  fecha_envio       timestamptz not null default now(),
  fecha_limite      date
);

create table respuestas (
  id              uuid primary key default gen_random_uuid(),
  empresa_id      uuid not null references empresas(id) on delete cascade,
  envio_id        uuid not null references envios(id) on delete cascade,
  pregunta_id     uuid not null references preguntas(id) on delete cascade,
  valor           text not null,  -- número, texto u opción, según tipo_respuesta
  respondido_en   timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 7. SALUD EMOCIONAL — pulso y riesgos psicosociales
--    Anónimos por diseño: sin colaborador_id.
-- ------------------------------------------------------------
create table pulsos (
  id                uuid primary key default gen_random_uuid(),
  empresa_id        uuid not null references empresas(id) on delete cascade,
  area_id           uuid references areas(id) on delete set null,
  fecha             date not null default current_date,
  sentimiento       text not null check (sentimiento in ('positivo','negativo','neutro'))
);

create table riesgo_factores (
  id            uuid primary key default gen_random_uuid(),
  empresa_id    uuid not null references empresas(id) on delete cascade,
  area_id       uuid references areas(id) on delete set null,
  factor        text not null,   -- ej. 'Carga y ritmo de tu trabajo'
  intensidad    numeric(3,1) not null check (intensidad between 0 and 10),
  creado_en     timestamptz not null default now()
);

-- Solo existe cuando alguien, tras marcar intensidad alta, decide
-- identificarse voluntariamente para pedir ayuda (opt-in).
create table solicitudes_apoyo (
  id                  uuid primary key default gen_random_uuid(),
  empresa_id          uuid not null references empresas(id) on delete cascade,
  riesgo_factor_id    uuid references riesgo_factores(id) on delete set null,
  nombre              text,
  contacto            text,
  atendido            boolean not null default false,
  notas               text,
  creado_en           timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 8. Índices básicos sobre las llaves foráneas más consultadas
-- ------------------------------------------------------------
create index on colaboradores (departamento_id);
create index on departamentos (area_id);
create index on preguntas (encuesta_id);
create index on envios (encuesta_id);
create index on envios (colaborador_id);
create index on respuestas (envio_id);
create index on respuestas (pregunta_id);
create index on riesgo_factores (area_id);

-- ------------------------------------------------------------
-- 9. Row Level Security — aislamiento por empresa
--    (repite este patrón en cada tabla con empresa_id)
-- ------------------------------------------------------------
alter table empresas          enable row level security;
alter table usuarios          enable row level security;
alter table areas             enable row level security;
alter table departamentos     enable row level security;
alter table colaboradores     enable row level security;
alter table encuestas         enable row level security;
alter table preguntas         enable row level security;
alter table envios            enable row level security;
alter table respuestas        enable row level security;
alter table pulsos            enable row level security;
alter table riesgo_factores   enable row level security;
alter table solicitudes_apoyo enable row level security;

create policy "acceso por empresa" on empresas
  for all using (id = auth_empresa_id());
create policy "acceso por empresa" on usuarios
  for all using (empresa_id = auth_empresa_id());
create policy "acceso por empresa" on areas
  for all using (empresa_id = auth_empresa_id());
create policy "acceso por empresa" on departamentos
  for all using (empresa_id = auth_empresa_id());
create policy "acceso por empresa" on colaboradores
  for all using (empresa_id = auth_empresa_id());
create policy "acceso por empresa" on encuestas
  for all using (empresa_id = auth_empresa_id());
create policy "acceso por empresa" on preguntas
  for all using (empresa_id = auth_empresa_id());
create policy "acceso por empresa" on envios
  for all using (empresa_id = auth_empresa_id());
create policy "acceso por empresa" on respuestas
  for all using (empresa_id = auth_empresa_id());
create policy "acceso por empresa" on pulsos
  for all using (empresa_id = auth_empresa_id());
create policy "acceso por empresa" on riesgo_factores
  for all using (empresa_id = auth_empresa_id());
create policy "acceso por empresa" on solicitudes_apoyo
  for all using (empresa_id = auth_empresa_id());

-- Nota: los colaboradores respondiendo por su enlace (token) NO usan estas
-- políticas — esa ruta se sirve con la llave de servicio (service_role) desde
-- el backend/edge function que valida el token, nunca con el usuario anónimo
-- del navegador. Así el token da acceso de escritura puntual sin exponer
-- el resto de los datos de la empresa.

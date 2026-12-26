-- Quién entra al panel. Cloudflare Access comprueba el correo; esta tabla decide qué puede hacer.
CREATE TABLE usuarios (
  correo    TEXT PRIMARY KEY CHECK (correo = lower(trim(correo)) AND correo LIKE '%_@_%'),
  rol       TEXT NOT NULL CHECK (rol IN ('admin', 'contenido')),
  activo    INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
  creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
) STRICT;

CREATE TABLE ajustes (
  clave TEXT PRIMARY KEY CHECK (clave IN ('correo_destino', 'meses_conservacion')),
  valor TEXT NOT NULL
) STRICT;

-- Los campos se llaman igual que en el formulario. «envio» evita guardar dos veces el mismo envío.
CREATE TABLE solicitudes (
  id             TEXT PRIMARY KEY CHECK (length(id) = 32),
  envio          TEXT UNIQUE,
  creada_en      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  idioma         TEXT NOT NULL CHECK (idioma IN ('es', 'en')),
  nombre         TEXT,
  apellido       TEXT,
  pre_celular    TEXT,
  celular        TEXT,
  correo         TEXT,
  tipo_evento    TEXT NOT NULL,
  lugar          TEXT,
  fecha          TEXT CHECK (fecha GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  hora           TEXT CHECK (hora GLOB '[0-2][0-9]:[0-5][0-9]'),
  invitados      INTEGER NOT NULL CHECK (invitados BETWEEN 1 AND 5000),
  moneda         TEXT NOT NULL CHECK (moneda IN ('DOP', 'USD')),
  presupuesto    TEXT NOT NULL,
  mensaje        TEXT,
  estado         TEXT NOT NULL DEFAULT 'nueva' CHECK (estado IN ('nueva', 'contactada', 'cotizada', 'cerrada', 'descartada')),
  aviso          TEXT NOT NULL DEFAULT 'pendiente' CHECK (aviso IN ('pendiente', 'enviado', 'error')),
  aviso_intentos INTEGER NOT NULL DEFAULT 0,
  aviso_error    TEXT,
  borrada_en     TEXT,
  -- O tiene los datos de la persona, o está borrada y no conserva ninguno.
  CHECK (
    (borrada_en IS NULL AND nombre IS NOT NULL AND apellido IS NOT NULL AND pre_celular IS NOT NULL
      AND celular IS NOT NULL AND correo IS NOT NULL AND mensaje IS NOT NULL)
    OR (borrada_en IS NOT NULL AND nombre IS NULL AND apellido IS NULL AND pre_celular IS NULL
      AND celular IS NULL AND correo IS NULL AND lugar IS NULL AND mensaje IS NULL AND envio IS NULL)
  )
) STRICT;
CREATE INDEX solicitudes_por_fecha ON solicitudes (creada_en DESC);
CREATE INDEX solicitudes_sin_aviso ON solicitudes (creada_en) WHERE aviso <> 'enviado' AND borrada_en IS NULL;

CREATE TABLE notas (
  id           INTEGER PRIMARY KEY,
  solicitud_id TEXT NOT NULL REFERENCES solicitudes (id),
  texto        TEXT NOT NULL CHECK (length(texto) BETWEEN 1 AND 2000),
  autor        TEXT NOT NULL,
  creada_en    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
) STRICT;
CREATE INDEX notas_por_solicitud ON notas (solicitud_id, id);

CREATE TABLE galeria (
  id         TEXT PRIMARY KEY CHECK (length(id) = 32),
  tipo       TEXT NOT NULL CHECK (tipo IN ('foto', 'video')),
  categoria  TEXT NOT NULL CHECK (categoria IN ('bodas', 'sociales', 'corporativos')),
  formato    TEXT NOT NULL DEFAULT 'normal' CHECK (formato IN ('normal', 'tall', 'wide')),
  r2_grande  TEXT,
  r2_pequena TEXT,
  ancho      INTEGER,
  alto       INTEGER,
  youtube_id TEXT CHECK (length(youtube_id) = 11),
  titulo_es  TEXT NOT NULL,
  titulo_en  TEXT NOT NULL,
  alt_es     TEXT NOT NULL,
  alt_en     TEXT NOT NULL,
  orden      INTEGER NOT NULL,
  visible    INTEGER NOT NULL DEFAULT 1 CHECK (visible IN (0, 1)),
  creado_por TEXT NOT NULL,
  creado_en  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  CHECK (
    (tipo = 'foto' AND r2_grande IS NOT NULL AND r2_pequena IS NOT NULL AND ancho > 0 AND alto > 0 AND youtube_id IS NULL)
    OR (tipo = 'video' AND youtube_id IS NOT NULL AND r2_grande IS NULL AND r2_pequena IS NULL)
  )
) STRICT;
CREATE INDEX galeria_en_orden ON galeria (visible, orden);

-- Quién hizo qué. Guarda el id de la solicitud, nunca los datos de la persona.
CREATE TABLE registro (
  id        INTEGER PRIMARY KEY,
  autor     TEXT NOT NULL,
  accion    TEXT NOT NULL,
  objeto_id TEXT,
  detalle   TEXT,
  creado_en TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
) STRICT;
CREATE TRIGGER registro_no_cambia BEFORE UPDATE ON registro BEGIN SELECT RAISE(ABORT, 'el registro no se cambia'); END;
CREATE TRIGGER registro_no_se_borra BEFORE DELETE ON registro BEGIN SELECT RAISE(ABORT, 'el registro no se borra'); END;

-- Envíos por hora. Guarda una huella de la IP hecha con una clave secreta, nunca la IP.
CREATE TABLE limites (
  huella TEXT NOT NULL,
  hora   TEXT NOT NULL,
  veces  INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (huella, hora)
) STRICT;

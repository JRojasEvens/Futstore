-- FutStore · script de la base de datos (PostgreSQL)
--
-- ARCHIVO GENERADO: no lo edites a mano. Para cambiar los datos de ejemplo edita
-- frontend/src/mocks/data.js y ejecuta: npm run db:generate
--
-- Crea las tablas del diseño (docs/04-base-de-datos) y carga datos de ejemplo.
-- ¡Cuidado! Borra las tablas si ya existen, así que reinicia la base de datos.
--
-- Uso con psql:      createdb futstore && psql -d futstore -f script.sql
-- Uso sin psql:      npm run db:setup
--
-- Cuentas de ejemplo (contraseña de todas: 12345678):
--   demo@futstore.cl · karla@futstore.cl · tito@futstore.cl

DROP TABLE IF EXISTS messages, favorites, posts, cards, rarities, users CASCADE;

-- ---------- Tablas ----------

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(40)  NOT NULL UNIQUE,
  email         VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  picture       TEXT NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE rarities (
  id    SERIAL PRIMARY KEY,
  name  VARCHAR(30) NOT NULL UNIQUE,
  color VARCHAR(7)  NOT NULL
);

CREATE TABLE cards (
  id          SERIAL PRIMARY KEY,
  rarity_id   INT NOT NULL REFERENCES rarities(id),
  player_name VARCHAR(80) NOT NULL,
  position    VARCHAR(5)  NOT NULL,
  club        VARCHAR(60),
  nation      VARCHAR(60),
  overall     SMALLINT NOT NULL CHECK (overall BETWEEN 1 AND 99),
  pace        SMALLINT,
  shooting    SMALLINT,
  passing     SMALLINT,
  dribbling   SMALLINT,
  defending   SMALLINT,
  physical    SMALLINT,
  image_url   TEXT
);

CREATE TABLE posts (
  id          SERIAL PRIMARY KEY,
  seller_id   INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id     INT NOT NULL REFERENCES cards(id),
  title       VARCHAR(120) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price       INTEGER NOT NULL CHECK (price > 0),
  status      VARCHAR(12) NOT NULL DEFAULT 'available'
              CHECK (status IN ('available', 'paused', 'sold')),
  image_url   TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE favorites (
  id         SERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id    INT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, post_id)
);

CREATE TABLE messages (
  id         SERIAL PRIMARY KEY,
  post_id    INT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  sender_id  INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- El nombre de usuario es único sin distinguir mayúsculas
CREATE UNIQUE INDEX users_username_lower_idx ON users (LOWER(username));
CREATE INDEX idx_posts_seller   ON posts(seller_id);
CREATE INDEX idx_posts_card     ON posts(card_id);
CREATE INDEX idx_messages_post  ON messages(post_id);

-- ---------- Datos de ejemplo ----------

INSERT INTO rarities (id, name, color) VALUES
  (1, 'Común', '#3b3b3b'),
  (2, 'Rara', '#6f6f6f'),
  (3, 'Épica', '#9d9d9d'),
  (4, 'Leyenda', '#cbcbcb'),
  (5, 'Icono', '#f3f3f3');

INSERT INTO users (id, username, email, password_hash, picture, created_at) VALUES
  (1, 'demo', 'demo@futstore.cl', '$2b$10$FutStoreDemoSalt2026aOSmUdRRt5drd8mu.0lSi.9mHNegXGaG2', '', '2026-09-01T10:00:00Z'),
  (2, 'karla_fut', 'karla@futstore.cl', '$2b$10$FutStoreDemoSalt2026aOSmUdRRt5drd8mu.0lSi.9mHNegXGaG2', '', '2026-09-03T10:00:00Z'),
  (3, 'tito_cards', 'tito@futstore.cl', '$2b$10$FutStoreDemoSalt2026aOSmUdRRt5drd8mu.0lSi.9mHNegXGaG2', '', '2026-09-05T10:00:00Z');

INSERT INTO cards (id, rarity_id, player_name, position, club, nation, overall, pace, shooting, passing, dribbling, defending, physical, image_url) VALUES
  (1, 4, 'Lucas Benítez', 'DC', 'Real Costanera', 'Argentina', 91, 88, 92, 81, 89, 42, 80, NULL),
  (2, 3, 'Mateo Arriaga', 'MCO', 'Atlético Riomar', 'España', 88, 80, 84, 90, 89, 58, 70, NULL),
  (3, 4, 'Thiago Valença', 'ED', 'Sporting Lagos', 'Brasil', 90, 95, 86, 83, 92, 40, 72, NULL),
  (4, 2, 'Joaquín Salvatierra', 'POR', 'Unión Austral', 'Chile', 84, 70, 60, 78, 65, 40, 82, NULL),
  (5, 3, 'Rodrigo Quiroga', 'DFC', 'Deportivo Andes', 'Uruguay', 86, 74, 55, 68, 70, 89, 87, NULL),
  (6, 2, 'Diego Almada', 'MC', 'FC Pampa', 'Argentina', 83, 76, 74, 85, 82, 70, 75, NULL),
  (7, 2, 'Bruno Cavalcanti', 'LTI', 'Sporting Lagos', 'Brasil', 82, 89, 66, 78, 84, 76, 73, NULL),
  (8, 2, 'Álvaro Mendizábal', 'MCD', 'Atlético Riomar', 'España', 80, 68, 62, 79, 72, 82, 81, NULL),
  (9, 1, 'Felipe Contreras', 'DC', 'Unión Austral', 'Chile', 76, 78, 77, 62, 74, 38, 76, NULL),
  (10, 1, 'Nicolás Peralta', 'ED', 'FC Pampa', 'Argentina', 77, 84, 72, 70, 78, 44, 66, NULL),
  (11, 1, 'Santiago Ocampo', 'MC', 'Deportivo Andes', 'Colombia', 75, 70, 68, 76, 73, 66, 70, NULL),
  (12, 1, 'Emiliano Rivas', 'DFC', 'Real Costanera', 'México', 74, 66, 45, 60, 58, 77, 79, NULL),
  (13, 5, 'Andrés Bastidas', 'MCO', 'Deportivo Andes', 'Colombia', 93, 86, 88, 94, 95, 60, 76, NULL),
  (14, 5, 'Hugo Salazar', 'POR', 'Real Costanera', 'España', 92, 74, 68, 84, 72, 46, 88, NULL),
  (15, 2, 'Cristóbal Lagos', 'LTD', 'Sporting Lagos', 'Chile', 81, 87, 68, 77, 82, 74, 72, NULL);

INSERT INTO posts (id, seller_id, card_id, title, description, price, status, image_url, created_at) VALUES
  (1, 2, 13, 'Andrés Bastidas · Icono 93', 'Icono con regate y pase de élite. Lo vendo para armar otro equipo.', 98000, 'available', '', '2026-09-20T00:00:00.000Z'),
  (2, 3, 1, 'Lucas Benítez · Leyenda 91', 'Delantero completo, ideal para el ataque. Respuesta rápida por mensaje.', 54000, 'available', '', '2026-09-21T00:00:00.000Z'),
  (3, 2, 3, 'Thiago Valença · Leyenda 90', 'Extremo veloz, perfecto para contraataques.', 49500, 'available', '', '2026-09-22T00:00:00.000Z'),
  (4, 3, 14, 'Hugo Salazar · Icono 92', 'El mejor portero del catálogo. Precio conversable.', 87000, 'available', '', '2026-09-23T00:00:00.000Z'),
  (5, 2, 2, 'Mateo Arriaga · Épica 88', 'Mediapunta creativa, buenas asistencias.', 21500, 'available', '', '2026-09-24T00:00:00.000Z'),
  (6, 3, 5, 'Rodrigo Quiroga · Épica 86', 'Central sólido y fuerte en el juego aéreo.', 18900, 'available', '', '2026-09-25T00:00:00.000Z'),
  (7, 2, 4, 'Joaquín Salvatierra · Rara 84', 'Portero confiable para equipos con presupuesto ajustado.', 6200, 'available', '', '2026-09-26T00:00:00.000Z'),
  (8, 3, 6, 'Diego Almada · Rara 83', 'Mediocampista equilibrado.', 5400, 'available', '', '2026-09-27T00:00:00.000Z'),
  (9, 2, 7, 'Bruno Cavalcanti · Rara 82', 'Lateral con mucha proyección ofensiva.', 4800, 'available', '', '2026-09-28T00:00:00.000Z'),
  (10, 3, 15, 'Cristóbal Lagos · Rara 81', 'Lateral derecho veloz.', 5100, 'available', '', '2026-09-29T00:00:00.000Z'),
  (11, 2, 9, 'Felipe Contreras · Común 76', 'Delantero de rotación.', 1200, 'available', '', '2026-09-30T00:00:00.000Z'),
  (12, 3, 10, 'Nicolás Peralta · Común 77', 'Extremo para completar plantilla.', 1500, 'available', '', '2026-10-01T00:00:00.000Z'),
  (13, 1, 8, 'Álvaro Mendizábal · Rara 80', 'Pivote defensivo, poco uso.', 3900, 'available', '', '2026-10-02T00:00:00.000Z'),
  (14, 1, 11, 'Santiago Ocampo · Común 75', 'Carta de relleno para el mediocampo.', 1100, 'available', '', '2026-10-03T00:00:00.000Z'),
  (15, 3, 12, 'Emiliano Rivas · Común 74', 'Defensa central, publicación en pausa.', 950, 'paused', '', '2026-10-04T00:00:00.000Z');

INSERT INTO favorites (id, user_id, post_id) VALUES
  (1, 1, 2);

-- Sincroniza los contadores de los id automáticos con los datos cargados
SELECT setval(pg_get_serial_sequence('users', 'id'), (SELECT MAX(id) FROM users));
SELECT setval(pg_get_serial_sequence('rarities', 'id'), (SELECT MAX(id) FROM rarities));
SELECT setval(pg_get_serial_sequence('cards', 'id'), (SELECT MAX(id) FROM cards));
SELECT setval(pg_get_serial_sequence('posts', 'id'), (SELECT MAX(id) FROM posts));
SELECT setval(pg_get_serial_sequence('favorites', 'id'), (SELECT MAX(id) FROM favorites));

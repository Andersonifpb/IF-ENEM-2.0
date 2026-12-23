-- Datas em UTC, no formato 2026-12-31T23:59:59.999Z: comparar como texto dá a ordem certa.
-- Contas. "login" é o e-mail do estudante ou o nome de usuário da equipe, sempre em minúsculas.
CREATE TABLE usuarios (
  id         TEXT PRIMARY KEY,
  papel      TEXT NOT NULL CHECK (papel IN ('aluno', 'geral', 'professor', 'monitor')),
  nome       TEXT NOT NULL,
  login      TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  foto       TEXT,
  criado     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- O navegador guarda o código da sessão em um cookie. Aqui fica só o hash dele.
CREATE TABLE sessoes (
  token_hash TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios ON DELETE CASCADE,
  criada     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  vista      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX sessoes_usuario ON sessoes (usuario_id);

-- "id" nasce no navegador, junto com o simulado: reenviar o mesmo simulado não cria outro resultado.
CREATE TABLE resultados (
  id         TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios ON DELETE CASCADE,
  data       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  total      INTEGER NOT NULL,
  ac         INTEGER NOT NULL,
  branco     INTEGER NOT NULL,
  seg        INTEGER NOT NULL,
  itens      TEXT NOT NULL
);
CREATE INDEX resultados_usuario ON resultados (usuario_id, data);

CREATE TABLE andamentos (
  usuario_id TEXT PRIMARY KEY REFERENCES usuarios ON DELETE CASCADE,
  versao     INTEGER NOT NULL DEFAULT 1,
  dados      TEXT NOT NULL
);

CREATE TABLE avisos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id TEXT NOT NULL REFERENCES usuarios ON DELETE CASCADE,
  data       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  lida       INTEGER NOT NULL DEFAULT false,
  titulo     TEXT NOT NULL,
  texto      TEXT NOT NULL,
  link       TEXT NOT NULL
);
CREATE INDEX avisos_usuario ON avisos (usuario_id, id);

CREATE TABLE sugestoes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id TEXT NOT NULL REFERENCES usuarios ON DELETE CASCADE,
  data       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  lida       INTEGER NOT NULL DEFAULT false,
  tipo       TEXT NOT NULL,
  texto      TEXT NOT NULL
);
CREATE INDEX sugestoes_usuario ON sugestoes (usuario_id);

-- Ajustes da equipe em questões e vídeo-aulas: uma linha só. "versao" impede que uma pessoa apague o trabalho de outra.
CREATE TABLE conteudo (
  unico  INTEGER PRIMARY KEY CHECK (unico = 1),
  versao INTEGER NOT NULL DEFAULT 0,
  dados  TEXT NOT NULL DEFAULT '{}'
);
INSERT INTO conteudo (unico) VALUES (1);

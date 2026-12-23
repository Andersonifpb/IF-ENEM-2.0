-- Links de recuperação de senha: valem 1 hora e uma única vez. Fica só o hash do código, como nas sessões.
CREATE TABLE recuperacoes (
  token_hash TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios ON DELETE CASCADE,
  criada     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX recuperacoes_usuario ON recuperacoes (usuario_id);

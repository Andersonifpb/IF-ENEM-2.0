-- Links de recuperação de senha: valem 1 hora e uma única vez. Fica só o hash do código, como nas sessões.
CREATE TABLE recuperacoes (
  token_hash text PRIMARY KEY,
  usuario_id uuid NOT NULL REFERENCES usuarios ON DELETE CASCADE,
  criada     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX recuperacoes_usuario ON recuperacoes (usuario_id);

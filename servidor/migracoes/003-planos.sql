-- Plano do estudante. "plano_ate" vazio = sem prazo. Depois do prazo, a conta volta a valer como grátis.
ALTER TABLE usuarios ADD COLUMN plano TEXT NOT NULL DEFAULT 'gratis' CHECK (plano IN ('gratis', 'pago'));
ALTER TABLE usuarios ADD COLUMN plano_ate TEXT;

-- Questões sorteadas por dia (horário de Brasília). Cada simulado conta uma vez, no dia em que começou,
-- mesmo que seja abandonado. "ids" impede trocar as questões de um simulado já contado.
CREATE TABLE uso (
  simulado_id TEXT PRIMARY KEY,
  usuario_id  TEXT NOT NULL REFERENCES usuarios ON DELETE CASCADE,
  dia         TEXT NOT NULL,
  questoes    INTEGER NOT NULL,
  ids         TEXT NOT NULL
);
CREATE INDEX uso_usuario ON uso (usuario_id, dia);

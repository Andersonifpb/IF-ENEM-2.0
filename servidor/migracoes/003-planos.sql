-- Plano do estudante. "plano_ate" vazio = sem prazo. Depois do prazo, a conta volta a valer como grátis.
ALTER TABLE usuarios
  ADD COLUMN plano     text NOT NULL DEFAULT 'gratis' CHECK (plano IN ('gratis', 'pago')),
  ADD COLUMN plano_ate timestamptz;

-- Questões sorteadas por dia (horário de Brasília). Cada simulado conta uma vez, no dia em que começou,
-- mesmo que seja abandonado. "ids" impede trocar as questões de um simulado já contado.
CREATE TABLE uso (
  simulado_id uuid PRIMARY KEY,
  usuario_id  uuid NOT NULL REFERENCES usuarios ON DELETE CASCADE,
  dia         date NOT NULL,
  questoes    int NOT NULL,
  ids         jsonb NOT NULL
);
CREATE INDEX uso_usuario ON uso (usuario_id, dia);

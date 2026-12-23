-- Contas. "login" é o e-mail do estudante ou o nome de usuário da equipe, sempre em minúsculas.
CREATE TABLE usuarios (
  id         uuid PRIMARY KEY,
  papel      text NOT NULL CHECK (papel IN ('aluno', 'geral', 'professor', 'monitor')),
  nome       text NOT NULL,
  login      text NOT NULL UNIQUE,
  senha_hash text NOT NULL,
  foto       text,
  criado     timestamptz NOT NULL DEFAULT now()
);

-- O navegador guarda o código da sessão em um cookie. Aqui fica só o hash dele.
CREATE TABLE sessoes (
  token_hash text PRIMARY KEY,
  usuario_id uuid NOT NULL REFERENCES usuarios ON DELETE CASCADE,
  criada     timestamptz NOT NULL DEFAULT now(),
  vista      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessoes_usuario ON sessoes (usuario_id);

-- "id" nasce no navegador, junto com o simulado: reenviar o mesmo simulado não cria outro resultado.
CREATE TABLE resultados (
  id         uuid PRIMARY KEY,
  usuario_id uuid NOT NULL REFERENCES usuarios ON DELETE CASCADE,
  data       timestamptz NOT NULL DEFAULT now(),
  total      int NOT NULL,
  ac         int NOT NULL,
  branco     int NOT NULL,
  seg        int NOT NULL,
  itens      jsonb NOT NULL
);
CREATE INDEX resultados_usuario ON resultados (usuario_id, data);

CREATE TABLE andamentos (
  usuario_id uuid PRIMARY KEY REFERENCES usuarios ON DELETE CASCADE,
  versao     int NOT NULL DEFAULT 1,
  dados      jsonb NOT NULL
);

CREATE TABLE avisos (
  id         int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id uuid NOT NULL REFERENCES usuarios ON DELETE CASCADE,
  data       timestamptz NOT NULL DEFAULT now(),
  lida       boolean NOT NULL DEFAULT false,
  titulo     text NOT NULL,
  texto      text NOT NULL,
  link       text NOT NULL
);
CREATE INDEX avisos_usuario ON avisos (usuario_id, id);

CREATE TABLE sugestoes (
  id         int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id uuid NOT NULL REFERENCES usuarios ON DELETE CASCADE,
  data       timestamptz NOT NULL DEFAULT now(),
  lida       boolean NOT NULL DEFAULT false,
  tipo       text NOT NULL,
  texto      text NOT NULL
);
CREATE INDEX sugestoes_usuario ON sugestoes (usuario_id);

-- Ajustes da equipe em questões e vídeo-aulas: uma linha só. "versao" impede que uma pessoa apague o trabalho de outra.
CREATE TABLE conteudo (
  unico  boolean PRIMARY KEY DEFAULT true CHECK (unico),
  versao int NOT NULL DEFAULT 0,
  dados  jsonb NOT NULL DEFAULT '{}'
);
INSERT INTO conteudo DEFAULT VALUES;

/* videoaulas.js · catálogo da biblioteca de vídeo-aulas (organizado em 20/12/2026)

   Todos os vídeos são do Portal da Matemática OBMEP (IMPA/OBMEP): aulas gratuitas, publicadas no canal
   oficial do Portal no YouTube e listadas nos módulos do Portal da OBMEP (portaldaobmep.impa.br).

   Cada assunto (mesmo "id" dos blocos do app.js) tem:
     modulos: [número do módulo no Portal da OBMEP, nome]  → viram os links "No Portal da OBMEP" do assunto
     videos:  [título, id do YouTube]                     → o id são os 11 caracteres depois de "v=" no link

   A ordem dos vídeos é a ordem de estudo sugerida (a sequência dos módulos do Portal: cada aula parte da anterior).
   Para incluir um vídeo: copie uma linha e troque o título e o id. Para tirar: apague a linha.
   Um vídeo removido pelo painel do administrador não volta sozinho, mesmo continuando aqui.
   Se o YouTube indicar que um vídeo deixou de existir, a biblioteca o esconde dos estudantes. */

const PORTAL_MODULO = "https://portaldaobmep.impa.br/index.php/modulo/ver?modulo=";
const FONTE_PORTAL = "Portal da Matemática OBMEP";

const VIDEOAULAS = {
  area: {
    modulos: [[20, "Áreas de Figuras Planas"], [78, "Teorema de Pitágoras e Aplicações"], [68, "Problemas envolvendo Áreas"]],
    videos: [
      ["Áreas 1: retângulos", "eLhcY0BrhMw"],
      ["Áreas 2: paralelogramos e triângulos", "7-x5YTX7aDY"],
      ["Áreas 3: losangos, trapézios, polígonos regulares e círculos", "7_c1MWRik3g"],
      ["Áreas 4: exercícios e área do setor circular", "MLVXrdKj55s"],
      ["Áreas 5: resolução de exercícios", "hUK7hsrtVrg"],
      ["Áreas 6: resolução de exercícios", "vUwZQzQgPkU"],
      ["Áreas 7: a fórmula de Heron", "aW_qHDBRS5c"],
      ["Áreas 8: razão entre áreas de triângulos", "eKsGoOck7Uw"],
      ["Áreas 9: razão entre áreas, exercícios", "2voFZds7478"],
      ["Teorema de Pitágoras: uma demonstração por áreas", "-kQTgRuR0tg"],
      ["Teorema de Pitágoras: relações métricas simples", "tyF8315XlEg"]
    ]
  },
  volume: {
    modulos: [[27, "Geometria Espacial 1: fundamentos"], [40, "Geometria Espacial 2: prismas e pirâmides"], [45, "Geometria Espacial 3: cilindros, cones e esferas"]],
    videos: [
      ["Volume do paralelepípedo reto-retângulo", "4jeu-RAPXao"],
      ["Princípio de Cavalieri", "wQpi2ZfrITw"],
      ["Um problema em um prisma retangular", "7Q6sXBnWgwI"],
      ["Volume da pirâmide, parte 1 (legendado)", "JGbQLa5RcDs"],
      ["Volume da pirâmide, parte 2", "2xwwsC5JMQo"],
      ["Volumes de sólidos semelhantes", "us4r20kgYE8"],
      ["Recipientes em forma de pirâmide", "bAXqHSMUEPo"],
      ["Volume do cilindro", "zUnUhxpG17o"],
      ["Cilindros: copos pela metade e cortes de salame", "o_N1a501e2Y"],
      ["Volume do cone", "THShF38zLCc"],
      ["Volume da esfera", "AqNwkiAw0Kk"],
      ["Problemas com volume da esfera e do cone (legendado)", "LOR-xz1cieY"]
    ]
  },
  probabilidade: {
    modulos: [[46, "Introdução à Probabilidade"], [47, "Probabilidade Condicional"], [51, "Probabilidade: miscelânea de exercícios"]],
    videos: [
      ["Probabilidade: introdução, parte 1", "WXYwPVR8_Hk"],
      ["Probabilidade: introdução, parte 2", "lHxn6SNLAes"],
      ["Probabilidade: introdução, parte 3", "mc-5ns0UnMc"],
      ["Espaço amostral finito e equiprovável", "ijnrJR8Besg"],
      ["Ferramentas básicas, parte 1", "sBOEJx96C5w"],
      ["Ferramentas básicas, parte 2", "vOwSvJxo64s"],
      ["Probabilidade: exercícios, parte 1", "k5j4kYdXMm4"],
      ["Probabilidade condicional", "RZ-Wnhvk8F0"],
      ["Probabilidade condicional e multiplicação, parte 1", "rBP8qYAd01M"],
      ["Probabilidade condicional e multiplicação, parte 2", "5DazEqU9CP4"],
      ["Lei binomial da probabilidade", "hR-BiJW6GY4"]
    ]
  },
  estatistica: {
    modulos: [[99, "Estatística Básica I"], [64, "Noções Básicas de Estatística"]],
    videos: [
      ["Estatística: o início", "BK6SehW7P9c"],
      ["Conceitos básicos", "GtKxwXkHWe8"],
      ["Representação gráfica", "6UKAK3az6AI"],
      ["O gráfico de setores", "wqEIpnxk9NE"],
      ["Média aritmética", "CzbXuvd-JaI"],
      ["Média aritmética ponderada", "2X5FAqqFM_g"],
      ["Mediana e moda", "gDq4Et9vpHc"],
      ["Exercício de medidas de posição", "P9yUdGF610A"],
      ["Medidas de posição: exercícios resolvidos", "QI2zG6zsO64"],
      ["Amplitude e distância interquartil", "pdOV_dqpqr0"],
      ["Variância e desvio padrão", "c8x_ZChTiLk"],
      ["Gráfico boxplot", "S6x__fjofxM"]
    ]
  },
  razao: {
    modulos: [[57, "Razões e Proporções"]],
    videos: [
      ["Razões", "BJeEFFBc8xc"],
      ["Exercícios sobre razões", "nYAsLjVPNuA"],
      ["Proporções", "XLzrXjJrwRY"],
      ["Proporções: continuação", "_7FZXHd4hBg"],
      ["Propriedades das proporções", "Utg_UdlvMUc"],
      ["Números diretamente proporcionais", "sxP3MiSWNhA"],
      ["Números inversamente proporcionais", "0Rsj8tUTK5A"],
      ["Regra de três simples", "bO2Nw0Ud6MI"],
      ["Regra de três composta", "0WI9qW1uLic"],
      ["Como resolver problemas de regra de três composta", "n1HnHH8cRyI"],
      ["Exercícios de regra de três composta", "qWZPbWAFA5g"]
    ]
  },
  porcentagem: {
    modulos: [[21, "Porcentagem"], [26, "Porcentagem e Juros"], [90, "Matemática Financeira"]],
    videos: [
      ["Porcentagem 1: definição e exemplos", "L6IY8izDAqs"],
      ["Porcentagem 2: resolução de exercícios", "f0N0EMBVvBQ"],
      ["Porcentagem 5: resolução de exercícios", "-Mz-VyzRSa0"],
      ["Porcentagem 7: ganho real", "mA8sYNY1vvw"],
      ["Aumentos e descontos", "w5JnzYLMqHQ"],
      ["Aumentos e descontos sucessivos", "E5Y2D1A0rVs"],
      ["Juros simples e juros compostos", "BpWLJlfQAr8"],
      ["Exercícios de juros simples e compostos", "P8pxekQQWYI"],
      ["Regime de juros simples", "0ThYwTBqVVA"],
      ["Regime de juros compostos", "2g2LCMY_di0"],
      ["Taxas equivalentes", "meoNjA7eyW0"],
      ["Inflação", "k0L-rB5eXG8"],
      ["Taxa real", "1ciDT7wKZFo"],
      ["Financiamentos: sistema SAC", "f37sNgA8mXs"],
      ["Financiamentos: tabela Price", "DnHJNTHYOB4"]
    ]
  },
  funcoes: {
    modulos: [[34, "Funções: noções básicas"], [35, "Função Afim"], [61, "Função Quadrática"], [94, "Função Exponencial"]],
    videos: [
      ["Funções: conceitos básicos", "DytqpyUMRm0"],
      ["Função real, plano cartesiano e gráfico", "FTdV--Cn5Dw"],
      ["Funções: resolução de exercícios, parte 1", "9LC3Y0aFa-Y"],
      ["Função afim: definição e propriedades básicas", "eKbehcUu1fA"],
      ["Função afim: caracterização", "aP9h36jUUCo"],
      ["Gráfico da função afim", "l8qOtCNb0W0"],
      ["Função afim: exercícios, parte 1", "INzRUKMFMqs"],
      ["Função afim: exercícios, parte 2", "qM7oBbEwzuM"],
      ["Função afim: exercícios, parte 3", "lyJusL0Sm3Y"],
      ["Função afim: exercícios, parte 4", "lO3M22KbclM"],
      ["Função afim: noções básicas, aula 1", "QVD1luUkkwE"],
      ["Função afim: noções básicas, aula 2", "jLDaHj1FtC8"],
      ["Função afim: noções básicas, aula 3", "ixM7t6yBBGM"],
      ["Função quadrática: definição, máximos e mínimos (legendado)", "aDoymUmbo6E"],
      ["Gráfico da função quadrática, parte 1", "ZcaFrxmEc_k"],
      ["Gráfico da função quadrática, parte 2", "b5KlShrqfDA"],
      ["Gráfico da função quadrática, parte 3", "FsvojfjWRl0"],
      ["Função quadrática: resolução de exercícios, parte 1", "WqsKKAbXcoo"]
    ]
  },
  combinatoria: {
    modulos: [[15, "Princípios Básicos de Contagem"], [16, "Métodos Sofisticados de Contagem"], [19, "Aplicações das Técnicas Desenvolvidas"]],
    videos: [
      ["Princípio fundamental da contagem", "ReSV1ZHR0iA"],
      ["Princípio fundamental da contagem: exercícios, parte 1", "XZM5KGfyAwY"],
      ["Princípio fundamental da contagem: exercícios, parte 2", "1L2W0ENxexI"],
      ["Fatorial e permutação simples (legendado)", "8XWx1B3Ccng"],
      ["Permutação simples: exercícios, parte 2", "T7Hhn5Mh3Us"],
      ["Permutação simples: exercícios, parte 3", "ZppfxpPXdVs"],
      ["Permutação simples: exercícios, parte 4", "bXQ4K35i50U"],
      ["Permutação com repetição", "5wubjx_HTYk"],
      ["Permutação com repetição: exercícios", "DhHMx0QwNkU"],
      ["Combinação", "-VNvbfOEi2A"],
      ["Permutação e combinação: exercícios variados, parte 1", "q9Un_xWOk3c"],
      ["Permutação e combinação: exercícios variados, parte 2", "J3F4_QlNt6Y"],
      ["Combinação e permutação circular: exercícios", "sKvbKBIA9ns"]
    ]
  },
  progressoes: {
    modulos: [[79, "Progressões Aritméticas"], [80, "Progressões Geométricas"]],
    videos: [
      ["Sequências", "wVKgcuOZn_Y"],
      ["Progressão aritmética: o início", "yrcin_TlrZo"],
      ["PA: exercícios introdutórios", "oMFxarXIZdk"],
      ["PA de razão e termos inteiros", "RlDxH5lCYRg"],
      ["Soma dos termos de uma PA", "EAmoWnzs6_8"],
      ["PA: exercícios de fixação", "Q7ul4-eW2Vs"],
      ["A progressão geométrica", "eTfzMIsRt9Y"],
      ["PG e taxa de crescimento", "EkB2YmyaW70"],
      ["A lei de formação de uma PG", "4FE7ulAcSxg"],
      ["Soma dos termos de uma PG finita", "RIKBzwfZ5Fs"],
      ["Soma dos termos de uma PG infinita", "dYXLHQ1dVms"]
    ]
  },
  equacoes: {
    modulos: [[44, "Equações e Inequações do Primeiro Grau"], [24, "Sistemas de Equações do Primeiro Grau"], [25, "Equações do Segundo Grau"]],
    videos: [
      ["Sistemas do 1º grau 1: método da adição", "iv9HM4Ww_uI"],
      ["Sistemas do 1º grau 2: método da substituição", "saNvSoonvSk"],
      ["Sistemas do 1º grau 3: resolução de exercícios", "KKyY6s6omco"],
      ["Sistemas do 1º grau 4: resolução de exercícios", "dRumodacp_s"],
      ["Sistemas do 1º grau 5: resolução de exercícios", "i614N2-4IGw"],
      ["Equação do 2º grau 1: exemplos e definição", "HZopWn9_Naw"],
      ["Equação do 2º grau 2: exemplo", "3yfGOFqe90A"],
      ["Equação do 2º grau 4: fórmula resolvente", "Gz_fPDy6178"],
      ["Equação do 2º grau 5: resolução de exercícios", "mrx44mqZEMA"],
      ["Equação do 2º grau 10: relações entre coeficientes e raízes", "HR8Wa13Mq0g"]
    ]
  },
  trigonometria: {
    modulos: [[11, "Triângulo Retângulo, Lei dos Senos e Cossenos"], [29, "Círculo Trigonométrico"], [42, "Funções Trigonométricas"]],
    videos: [
      ["Razões trigonométricas: exercícios, parte 1", "zadv--cnqvY"],
      ["Razões trigonométricas: exercícios, parte 2", "Mq1ITNL8Cg8"],
      ["Lei dos cossenos", "zNpXLuldA6A"],
      ["Lei dos cossenos: exercícios", "oI_WWy1EdxM"],
      ["Lei dos senos", "QTAlr45zCmY"],
      ["Lei dos senos e dos cossenos: exercícios, parte 1", "TXW5sIZ6ILE"],
      ["Lei dos senos e dos cossenos: exercícios, parte 2", "2vfwLWwUc8Q"],
      ["Graus e radianos", "GTKEylBnQDU"],
      ["Circunferência trigonométrica", "6tqbSuGy3ec"],
      ["Circunferência trigonométrica no GeoGebra", "nHBeoygMkgU"],
      ["Seno e cosseno na circunferência trigonométrica", "7e7nNpjxSTA"],
      ["Redução ao 1º quadrante", "MJ8Yc4l6RWE"],
      ["Relação fundamental da trigonometria", "lgVZmvDf5uQ"]
    ]
  },
  geral: {
    modulos: [[102, "Grandezas e Unidades de Medida"], [43, "Sistemas de Medidas e Medidas de Tempo"], [54, "Unidades de Medida de Comprimento e de Áreas"]],
    videos: [
      ["Mudanças de unidades", "lFNW-GEIoSU"],
      ["Mudanças de unidades quadráticas e cúbicas", "Y3neJdy7cVY"],
      ["Razões de unidades", "OqItjO_Kn38"],
      ["Notação científica", "CCOHgX20t4k"],
      ["Ordem de grandeza", "_XhXoJD3TNM"],
      ["Unidades de medida de tempo", "ro5lhXXh2-w"],
      ["Unidades de medida de tempo: exercícios", "HFFUHIzHS3U"]
    ]
  }
};

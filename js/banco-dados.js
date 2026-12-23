/* banco-dados.js · gabaritos e vídeos
   2025 = caderno AMARELO, 2º dia (questões 136 a 180). A 178 foi anulada pelo Inep e fica fora dos sorteios.
   2024 = caderno CINZA, 2º dia (questões 136 a 180).
   Fontes: gabarito oficial do Inep divulgado pela imprensa (O Povo, 19/11/2025) e correção do Estratégia
   Vestibulares (2024). Confira com os PDFs oficiais em gov.br/inep antes de usar com os alunos.
   Cada linha de gabarito tem 45 letras, na ordem das questões 136 a 180. */
const BANCO_VERSAO = 3;   // 3 = questões classificadas por assunto e dificuldade
const CADERNO = {  2026:"Amarelo", 2025:"Amarelo", 2024:"Cinza" };
const _g = s => s.replace(/ /g, "").split("");
const GAB_2026 = _g("BEDAB AABCD ECAEE CDXCA CCDCD DBDCE DAEEB BBBBE DDAAC");
const GAB_2025 = _g("CECCA DDBEB CACEC BDDDB ADEEA BBECC DABEA DDEBE AAXCC");
const GAB_2024 = _g("DBCEC EACAD ABBEC BEDAD CCDCC ABBBC ECEBC EADAB BADDD");
/* Imagens existentes de 2024: a 136 (questão-136-2024.png) e 138 a 177 (138.png ...). Acrescente números aqui quando adicionar mais. */
const ARQ_2024 = [136, ...Array.from({ length:40 }, (_, i) => 138 + i)];
/* "assunto" = id de bloco (area, volume, probabilidade, estatistica, razao, porcentagem, funcoes, combinatoria,
   progressoes, equacoes, trigonometria, geral). "dif" = "f", "m" ou "d" (fácil, média, difícil). */
/* Convenção REAL dos arquivos de questões, por ano. Em servidores Linux, maiúsculas e minúsculas fazem diferença,
   então .png e .PNG são arquivos diferentes:
     2025 -> questão-136-2025.PNG   (extensão em MAIÚSCULAS, de 136 a 180)
     2024 -> questão-136-2024.png   (a 136) e 138.png ... 177.png (minúsculas)
   Se algum dia a convenção mudar, altere só esta tabela. Para conferir os arquivos reais, abra diagnostico-imagens.html:
   ela tenta cada caminho no navegador e, se não achar, diz qual variação do nome existe (com ou sem acento, .png ou .PNG). */
const PASTA_QUESTOES = "img/imgquestoes/";
const PREFIXO_QUESTAO = "questão";
const CONVENCAO_ARQUIVO = {
  2026: num => `questao-${num}-2026.png`,
  2025: num => `${PREFIXO_QUESTAO}-${num}-2025.PNG`,
  2024: num => num === 136 ? `${PREFIXO_QUESTAO}-136-2024.png` : `${num}.png`
};
const arquivoQuestao = (ano, num) => CONVENCAO_ARQUIVO[ano](num);
const caminhoQuestao = q => encodeURI(PASTA_QUESTOES + q.arq);
/* Classificação das questões: número -> "assunto dificuldade". Primeira versão feita por IA a partir das imagens, A REVISAR
   por um professor (lista com os motivos em revisao/classificacao-questoes.csv). A dificuldade é estimativa, não dado do Inep.
   Questão nova sem linha aqui entra como "geral" e "m". */
const CLASSIFICACAO = {
  2026: {
    136:"geral f", 137:"porcentagem m", 138:"porcentagem f", 139:"combinatoria d", 140:"probabilidade m",
    141:"geral f", 142:"volume m", 143:"area m", 144:"estatistica f", 145:"porcentagem m",
    146:"estatistica f", 147:"geral f", 148:"probabilidade d", 149:"razao m", 150:"razao f",
    151:"razao m", 152:"funcoes d", 154:"porcentagem m", 155:"funcoes m", 156:"geral m",
    157:"geral f", 158:"geral m", 159:"equacoes m", 160:"area m", 161:"estatistica f",
    162:"funcoes d", 163:"equacoes m", 164:"area d", 165:"volume m", 166:"razao m",
    167:"probabilidade f", 168:"volume m", 169:"porcentagem d", 170:"estatistica m", 171:"area d",
    172:"razao m", 173:"area m", 174:"funcoes d", 175:"trigonometria d", 176:"area m",
    177:"razao m", 178:"area m", 179:"combinatoria m", 180:"geral f"
  },
  2025: {
    136:"area m", 137:"porcentagem d", 138:"geral m", 139:"estatistica f", 140:"geral f",
    141:"volume m", 142:"funcoes f", 143:"geral f", 144:"volume m", 145:"probabilidade m",
    146:"razao m", 147:"funcoes m", 148:"estatistica m", 149:"porcentagem f", 150:"razao f",
    151:"volume d", 152:"razao m", 153:"geral f", 154:"probabilidade m", 155:"estatistica m",
    156:"trigonometria d", 157:"estatistica d", 158:"estatistica m", 159:"trigonometria d", 160:"geral m",
    161:"porcentagem d", 162:"combinatoria m", 163:"razao f", 164:"razao f", 165:"porcentagem m",
    166:"geral f", 167:"geral m", 168:"volume m", 169:"probabilidade d", 170:"geral f",
    171:"progressoes m", 172:"razao m", 173:"geral f", 174:"volume m", 175:"area m",
    176:"funcoes d", 177:"area m", 179:"combinatoria d", 180:"razao f"
  },
  2024: {
    136:"volume m", 138:"funcoes f", 139:"estatistica f", 140:"razao m", 141:"combinatoria m",
    142:"probabilidade m", 143:"volume m", 144:"area m", 145:"razao m", 146:"geral m",
    147:"estatistica m", 148:"combinatoria m", 149:"probabilidade m", 150:"funcoes m", 151:"probabilidade m",
    152:"razao m", 153:"geral f", 154:"progressoes d", 155:"area d", 156:"area m",
    157:"razao d", 158:"razao m", 159:"equacoes f", 160:"geral m", 161:"trigonometria f",
    162:"funcoes d", 163:"funcoes d", 164:"geral f", 165:"funcoes m", 166:"volume m",
    167:"estatistica f", 168:"area m", 169:"funcoes f", 170:"equacoes d", 171:"razao m",
    172:"estatistica f", 173:"porcentagem f", 174:"geral f", 175:"porcentagem f", 176:"funcoes d",
    177:"progressoes m"
  }
};
const classificar = (ano, num) => { const [assunto, dif] = ((CLASSIFICACAO[ano] || {})[num] || "geral m").split(" "); return { assunto, dif }; };
const BANCO = [];
GAB_2026.forEach((g, i) => { const num = 136 + i; if(g !== "X") BANCO.push({ n:2000 + num, num, ano:2026, caderno:CADERNO[2026], arq:arquivoQuestao(2026, num), gab:g, ...classificar(2026, num) }); });
GAB_2025.forEach((g, i) => { const num = 136 + i; if(g !== "X") BANCO.push({ n:num, num, ano:2025, caderno:CADERNO[2025], arq:arquivoQuestao(2025, num), gab:g, ...classificar(2025, num) }); });
ARQ_2024.forEach(num => BANCO.push({ n:1000 + num, num, ano:2024, caderno:CADERNO[2024], arq:arquivoQuestao(2024, num), gab:GAB_2024[num - 136], ...classificar(2024, num) }));

/* Vídeo-aulas do Portal da Matemática OBMEP/IMPA (módulo Função Afim, prof. Gustavo Adolfo): [título, id do YouTube] */
const VIDEOS_EXTRAS = { funcoes: [
  ["Função afim: definição e propriedades básicas (OBMEP)", "eKbehcUu1fA"],
  ["Função afim: caracterização (OBMEP)", "aP9h36jUUCo"],
  ["Gráfico da função afim (OBMEP)", "l8qOtCNb0W0"],
  ["Função afim: resolução de exercícios, parte 1 (OBMEP)", "INzRUKMFMqs"],
  ["Função afim: resolução de exercícios, parte 2 (OBMEP)", "qM7oBbEwzuM"],
  ["Função afim: resolução de exercícios, parte 3 (OBMEP)", "lyJusL0Sm3Y"],
  ["Função afim: resolução de exercícios, parte 4 (OBMEP)", "lO3M22KbclM"],
  ["Função afim: noções básicas I, aula 1 (OBMEP)", "QVD1luUkkwE"],
  ["Função afim: noções básicas I, aula 2 (OBMEP)", "jLDaHj1FtC8"],
  ["Função afim: noções básicas I, aula 3 (OBMEP)", "ixM7t6yBBGM"] ] };

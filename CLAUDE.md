# Jogos do Dia — notas para quem mexe no código

## Alvo principal: app instalado na tela inicial do iPhone

O dono usa **sempre** o painel instalado na tela inicial do iPhone (PWA em modo standalone).
Otimize, teste e decida pensando nesse modo primeiro; navegador comum é secundário.

O que muda nesse modo (já tratado no código, manter ao mexer):

- **Links externos** abrem numa janela por cima do app, e a página de baixo **não** recebe
  `visibilitychange`. Para perceber a volta: relógio que "pula", `focus` e o primeiro toque
  (`index.html`, bloco "Tempo nos jogos externos").
- **Bandejas e janelas fixas**: o iPhone recorta o que é `position: fixed` perto da borda de baixo;
  `comum/tema.js` solta as bandejas (`.overlay`, `.sheet-bg`) e trava a rolagem enquanto estão abertas.
- **Vibração** (`comum/tema.js`, `<label data-haptic-trigger>`): não recriar o botão durante o próprio
  toque; rodar a ação em `setTimeout(…, 0)`.
- **Telas dos jogos** (`<html data-fixa>`): sem zoom e sem rolar a página.
- **Painel**: jogos da casa em lista (desde 04/11/2026), não em grade; desde 05/11/2026 um cartão por jogo, igual aos outros jogos
  (ícone 46px e o mesmo círculo à direita nas duas listas). O nível do dia aparece uma vez só, sob o
  título (`#diaNivel`: "quinta, 5 nov · nível 4 de 7" + pontinhos); os cartões não têm pílula de nível antes de jogar. Nunca rola para o lado. Grades com `minmax(0, 1fr)` (nunca `1fr` puro) e `html, body { overflow-x: clip }`;
  conferir em 320–430 px que `document.documentElement.scrollWidth === innerWidth`.
- **Barra de abas** (09/11/2026, opção "B"; desde 10/11/2026 com 4 abas: Jogos · Ranking · Estatísticas · Ajustes — Amigos entrou no Ranking), no rodapé do painel (a mesma
  cápsula de vidro dos outros apps, com gota sob a aba e encolhendo ao rolar). Substituiu os botões redondos do topo. Abas trocam
  a página com `irPara(hash)` (replaceState, sem empilhar); o perfil de uma pessoa empilha e tem "voltar". Pontinho de amigo novo na aba Ranking.
- **Topo do painel** (11/11/2026): à direita do título, o resumo do dia (`#resumoDia`: 🔥 sequência = dias seguidos jogando, `seqPainel`, o mesmo
  número do Ranking e das Estatísticas; anel + "3/13" feitos hoje; toque = Estatísticas). Na linha de baixo, "qua, 11 nov · nível 3" + pontinhos
  (dia abreviado; "de 7" só onde cabe) e, à direita, o tempo para os novos desafios (`#novos`, ampulheta + "14h 12min"; segundos só na última hora).
- **Protetor de sequência ❄️** (25/11/2026; marcador opção "B", 27/11/2026): um a cada 7 dias seguidos jogando e um a mais em 30, 100 e 365
  dias; limite 2 (3 com 30 dias, 4 com 100, 5 com 365); um dia sem jogo gasta um sozinho e a sequência continua (o dia não soma). Tudo
  refeito do histórico (`gelo()` em index.html, sem estado guardado). No topo, selo azul com o número na chama (`.gl-b`); nas Estatísticas,
  cartão `#geloCard` (toque = "como funciona"); aviso `#geloAviso` quando um foi gasto; dia protegido em azul-gelo no gráfico e no calendário.
- **Pílulas de resultado** (`.pl`, `statusText`, 28/11/2026): só os números do jogo (✓ 7/10, ⏱ 3:15, ✓ 1204, ✓ 10/9) — sem troféu, dica,
  "pts" nem %.
- **Feito** (11/11/2026): igual nas duas listas do painel — o cartão segue normal, com ✓ verde, e vai para o fim da lista (em aberto primeiro, como na doca). Nada riscado.
- **Área segura**: respeitar `env(safe-area-inset-*)` em cima (notch) e embaixo (barra de gestos).

## Nuvem e ranking com amigos (Firebase, desde 09/11/2026)

- Projeto Firebase **Puzzle Tracker** (`puzzle-tracker-c683a`, Firestore em southamerica-east1; app web "Jogos do Dia").
  Login anônimo (sem cadastro, criado ao entrar no Ranking) + e-mail/senha opcional para outro aparelho.
  Regras em `firestore.rules` (cópia; publicar pela ferramenta do Firebase). **Cuidado**: a ferramenta do Firebase no Mac
  guarda o projeto ativo por pasta e o mesmo usuário tem o projeto **Nightrun** (`nightrun-3a57c`, pasta /tmp): publicar
  sempre a partir de `~/Projetos/Cachola/app-web/firebase-regras` (criada em 29/12/2026, fora do git, com `.firebaserc` fixado no projeto certo; copiar
  o `firestore.rules` para lá antes) com o projeto ativo conferido (`firebase_get_environment`) antes do deploy. `/var/tmp` não serve mais: a ferramenta
  diz que trocou o projeto e continua no Nightrun. No fim, devolver a pasta ativa que estava (o Bardo usa `~/Projetos/bardo-firebase`).
- `nuvem.js` (módulo, SDK 10.14.1 do gstatic; só o painel carrega): copia para `users/{uid}/prog/{chave}` as chaves dos
  jogos (os prefixos do backup, `BK_PREFIXOS`) e traz o que mudou em outro aparelho; se mudou dos dois lados, junta
  (partida terminada vale mais; Gerânio soma as achadas; o estado do painel soma histórico e resultados — `fundirPainel`).
- Ranking (página `#ranking`, botão de troféu no topo; opção "A": um cartão por jogo, Hoje | Semana, dias anteriores):
  grupos por código de 6 letras (`grupos/{cod}`, membros e apelidos); cada resultado vai para `grupos/{cod}/res/{dia_jogo_uid}`
  (`resultadosParaRanking`, retroativo até 2 anos: lê os dias que cada jogo da casa guardou — `eclipse:dia:N`, `sanduba-daily-…` — e
  completa com `state.results`; ao entrar ou entrar em outro grupo, manda o histórico todo). Critério: Gerânio pontos; Sanduba e 5PILA
  tentativas (quem não acertou vai para o fim); Brigadeiro inclinações; os da casa, tempo; os de fora, o tempo fora do app
  (aproximado, "~"). Sempre mostra quem usou dica (💡). Semana: mais 1º lugares, depois mais jogos.
- Ranking = uma aba só (opção "B", 10/11/2026; a aba Amigos acabou, `#amigos` abre Ranking → Pessoas): no topo, o nome do grupo
  grande com "⌄" abre o menu do grupo (`gSheetMenu`, o ÚNICO lugar para trocar de grupo, convidar, editar — quem criou —, sair,
  entrar com código e criar); botão de convidar ao lado; linha com as bolinhas e "N pessoas · você criou"; seções Hoje | Semana | Pessoas
  (`rkModo`). Pessoas (`rkPessoas`): cada um com o que jogou hoje e o duelo da semana com você (você: sequência de dias), convite e
  "Editar grupo". Sem grupo: tela "Jogue com amigos" (criar / "Tenho um código de convite").
- Ranking (11/11/2026): em Semana não há mais o placar em cima (repetia a classificação): a manchete ("Bia lidera a semana") é o título da
  classificação. As regras saíram do pé da página: botão "Como funciona o ranking" (`rkComoFunciona`, bandeja). Em Pessoas, o duelo numa linha: "você 1 × 2 Bia".
- Ranking (09/11/2026): faixa com os 7 dias da semana (fora de hoje, botão "↩ Voltar para hoje"; tocar de novo na aba também volta), placar do dia/semana (opção "B": todo mundo com os 1º lugares, coroa em quem lidera, você primeiro no empate — `rkPlacar`), bolinhas coloridas por pessoa
  (`rkCor`), quem não jogou numa linha só; Semana com barras de 1º lugares e o melhor de cada jogo. Uma consulta por semana (`rkSemanaDados`, cache de 1 min).
  Só quem criou o grupo
  (`dono`) renomeia e remove pessoas (bandeja "Editar grupo"; regras em firestore.rules); `confereGrupos` esquece grupos de onde a pessoa saiu.
- Backup (exportar/importar, 09/11/2026): leva o apelido e os grupos (códigos), não a conta (`jogosDoDia.nuvem` fica fora,
  `BK_FORA`); ao importar, a conta deste aparelho reenvia tudo e `reentraGrupos` entra de novo nos grupos (`jogosDoDia.reentrar`).
  Num aparelho novo a pessoa vira outro membro do grupo; para seguir a mesma, e-mail e senha.
- **Troca de atalho sem virar outra pessoa** (30/11/2026; o dono reinstalou para ter o ícone do modo e o app novo entrou no grupo como
  outro participante): cada conta tem um **passe** (segredo aleatório em `jogosDoDia.nuvem.passe`, cópia em `grupos/{cod}/chaves/{uid}`, que
  ninguém lê; gravado ao criar/entrar e, para quem já estava, em `confereGrupos`). O backup leva `grupos.uid` + `grupos.passe`; ao importar
  num atalho novo, `reentraGrupos` chama `nuvem.assumir(cod, uidVelho, passe)`: grava `grupos/{cod}/trocas/{uidNovo}` (as regras conferem o
  passe com o da chave antiga), troca o id em `membros`, `nomes` e `dono` e apaga os resultados antigos (os novos sobem com o histórico).
  Backup sem passe (anterior a 30/11/2026) entra como participante novo e avisa para usar o e-mail da conta antiga.
- Configurações (aba Ajustes) → Conta na nuvem: apelido, última sincronização, ligar e-mail e senha, entrar numa conta com e-mail
  ("Esqueci a senha": e-mail de redefinição do próprio Firebase, em pt-BR — `recuperarSenha`); "Histórico no ranking: N resultados, desde
  dd/mm" (`estado.envio`) e "Enviar meu histórico de novo" (`reenviaTudo`). `RES_V` em nuvem.js: subir faz todo mundo reenviar tudo (3 desde 10/11/2026).
- **Ao vivo** (22/11/2026): o resultado sobe para o grupo **na hora em que a partida termina**, de dentro do próprio jogo
  (`amigosEnvia` em comum/recorde.js, chamado por comum/proximo.js quando acaba e pelo Gerânio a cada palavra depois de feito; mesmo
  formato de `resultadosParaRanking`, para não reenviar). Os jogos carregam `nuvem.js` só se há conta com grupo (sem atrasar o tabuleiro) e
  ouvem os resultados de hoje do 1º grupo (`ouvirDia`, onSnapshot; para ao esconder a página): a pílula da posição (`poePos`, evento
  `grupo-hoje`) e o bloco do grupo no fim se redesenham quando um amigo termina. O painel aberto também ouve (`ouveGrupoHoje`):
  faixas dos cartões, pontinho do Ranking e a página do Ranking em hoje (se for o mesmo grupo e não houver perfil ou bandeja aberta).
  `cacheGrupo` (nuvem.js) é o único que grava `jogosDoDia.grupo`.
- Amigos fora da página de ranking (09/11/2026): o painel guarda os resultados de hoje do 1º grupo em `jogosDoDia.grupo`
  (não vai para a nuvem). Com ele: no fim de cada jogo da casa, `grupoFim` (comum/recorde.js, chamado por `semanaFim`)
  mostra "Nº de M no grupo", o pódio do dia com 💡 e quem ainda não jogou, no mesmo cartão do bloco da semana, logo acima
  dele (desde 28/11/2026, opção "B": só aparece quando mais alguém do grupo já jogou — sozinho, some; título pequeno "2º DE 3 NO GRUPO · FAMÍLIA"
  + Ranking ›, lista posição/nome/resultado, quem falta numa linha; no minimalista sem cartão, linha fina em cima); no painel, uma faixa embaixo do cartão de cada jogo (opção "A", 09/11/2026; fora do link, não apaga com o jogo feito):
  depois de jogar, "🥇 1º de 2" + quem está perto ("Bia 3:40 💡" / "Bia lidera com 142 pts"); antes, quem jogou, o melhor e "sua vez ›" (toque = Ranking) e um pontinho no troféu quando há
  resultado novo de amigo (`jogosDoDia.rankVisto`). Toque num nome no ranking = perfil (refeito em 02/12/2026, abaixo).

- **Pasta de jogo renomeada** (29/12/2026): o fim de jogo acha o jogo pela pasta (`PASTA` em comum/recorde.js: pasta → id). O Cofre ficou
  sem o ranking do grupo e sem envio na hora porque lá ainda estava a pasta antiga (`engrenagem`). Renomeou uma pasta: atualizar `PASTA`.

- **Perfil no Ranking, refeito** (02/12/2026, pedido do dono: as duas telas estavam ruins): **ao tocar em você no
  Ranking, o app abre a aba Estatísticas** — não há perfil de si mesmo (a tela repetia o seletor Semana | Mês | Sempre e
  os números das Estatísticas). O perfil agora é **só de outra pessoa**: cabeçalho com avatar, nome, sequência e grupo;
  "Duelo" compacto (total, barra, empates) com "Por jogo" **recolhido** num `<details>` (resumo "Por jogo · N"), "Hoje"
  lado a lado com o vencedor em tinta e "Recordes". Saíram os números gigantes, a barra dourada, os emojis e a tabela
  antiga; a dica virou uma etiqueta com espaço. Os cartões usam `.gc` (área de pontos no minimal, superfície no normal);
  números em Doto; `.pf-page` reserva o pé para a barra de abas. Um estado antigo de perfil de si mesmo também redireciona
  para Estatísticas. O "Abrir o Ranking" da Conta passou a usar `irPara` (chamava `abrirPagina`, que não existia).

## Consistência visual (muito importante)

- **Revisão geral de 11/11/2026** (o dono pediu para aplicar tudo, sem prévia): manter estes padrões ao mexer.
  - **Alvos de toque**: 44 px ou mais. Botão pequeno ganha área invisível (`::after` com `inset` negativo), como `.gh-back`, `.gh-btn`, setas da semana.
  - **Texto**: nada abaixo de 11 px (`.69rem`), fora as iniciais dentro das bolinhas.
  - **Nível**: sempre "nível N de 7" (painel, jogos, Sanduba e 5PILA; nada de "3/7" nem "Normal" na linha do dia).
  - **Desfazer e recomeçar**: os mesmos ícones em todos (desfazer = seta curva para trás; recomeçar = círculo anti-horário; nada de lixeira). Recomeçar sempre
    dá para desfazer. Ponto Cruz tem Recomeçar ao lado de Anotar. No Brigadeiro (opção "A", 28/11/2026) os dois ficam nos cantos ao lado do ↑
    (`.tec .acao`, sem fundo de tecla, ícone + nome), como o teclado físico.
  - **Cabeçalho dos jogos**: mesmo topo (12 px + área segura) e laterais (16 px) em todos, inclusive Sanduba e 5PILA, para não pular ao trocar pela doca.
  - **Ajustes**: listas agrupadas do iOS (`.set-grupo`: um cartão por assunto, linhas `.set-btn` com ícone, texto `.tx` e seta; `.set-info` para linha só de leitura). Nada de link sublinhado solto.
  - **Adicionar jogo** (02/12/2026): o botão do pé da lista **saiu** — adicionar e gerenciar ficam só em Ajustes → Jogos → “Gerenciar jogos” (a bandeja tem o formulário no topo e a lista abaixo). No minimalista os primários dessa bandeja e do backup são **tinta** (`.add-btn`; o secundário `.bk-sec` fica em `--m-tom`), e o “Pronto” dos sheets (`.x-ok`) também — o `--green` do painel vira `--m-ok-bg` (feito), e sem a regra os botões ficariam verdes.
  - **Seletor com muitos itens** (jogo das Estatísticas): fileira de ícones que rola (`.jg-rola`), não seletor segmentado.
  - **Faixa de resultado**: com grupo, mostra a pílula da posição ("🥇 1º de 3", `.fim-pos`, `grupoPos` em comum/recorde.js).
  - **Instrução fixa embaixo do tabuleiro**: some para quem já terminou o jogo 5 vezes (`jogoVeterano(prefixo)` em comum/tema.js); avisos e contagens continuam.
  - Sanduba abre o "Como jogar" na primeira visita, como os outros.

- Reaproveitar sempre os componentes comuns em vez de desenhar de novo em cada jogo:
  cabeçalho (`comum/cabecalho.css/js`), dica (`comum/dica.js`), fim de jogo, e o **teclado**
  (`comum/teclado.js` → `ghTeclado`, estilo `.gh-kb` em `cabecalho.css`, o mesmo do 5PILA e do Sanduba).
  Cada jogo só troca as cores (`--kb-bg`, `--kb-ink`, `--kb-dim`).

- **Seletores** (segmented control, opção "A", 10/11/2026): padrão do iOS 26, em `comum/tema.js` (vale para todas as páginas):
  trilho em cápsula cinza e pílula clara que desliza até a opção escolhida (`.sg-pill`). Pega `.segx`, `.seg2`, `.modo` (Gerânio),
  `#theme-seg` (5PILA) e `[data-seg]`; escolhida = `aria-checked`/`aria-pressed="true"` ou `.active`/`.on`. Seletor novo: usar um desses.

- **Fim de partida** (opção "C", 10/11/2026; `comum/proximo.js` + `cabecalho.css`): a doca de jogos (`.gh-doca`, faixa de vidro com o
  início fixo e os outros jogos do dia numa fileira que rola para o lado — em aberto primeiro, feitos no fim, apagados com ✓; nenhum outro destaque) fica embaixo da faixa de
  resultado no jogo e no pé da bandeja de resultado, no lugar do antigo botão "Próximo". Jogo livre (modo de teste) mantém Início/Jogar outro.
  Bandeja de resultado com ícone menor (64px). Partida terminada = `#controls.done`, `.gh-fim.on` ou `body.acabou` (Ponto Cruz,
  Brigadeiro e, desde 10/11/2026, Gerânio — que não tem faixa de resultado, só a doca). Em todos: tabuleiro, faixa de resultado, doca;
  a dica do próprio jogo (`#tip`) some. **Contagem para os novos desafios** (opção "A", 10/11/2026): só no topo do painel (`#novos`,
  reloginho + tempo restante "12:28:15", pequeno e discreto) — todos os jogos da casa trocam à meia-noite; nada de "Próximo X em" nos jogos
  nem nas bandejas (`.fim-count`/`.fim-cd` escondidos em cabecalho.css).

## Modo minimalista (27/11/2026)

- Chave em Ajustes ("Modo minimalista", `#minimalSw`) → `localStorage["jogosDoDia.minimal"] = "1"` e recarrega; vale em todas as páginas
  (`comum/tema.js`: põe `<html data-minimal>` e `data-jogo="pasta|painel"`, carrega `comum/minimal.css` e a Doto do Google Fonts; o texto é IBM Plex Mono, guardada em `comum/fontes`).
- Estética Nothing Phone (escolhas do dono): **mono + 1 acento** (vermelho `--m-red` = agora/ativo; verde `--m-ok` = certo/feito, desde 10/12/2026; onde a cor era regra, vira forma —
  Brigadeiro: círculo, quadrado, triângulo, losango; 5PILA: certa verde cheia, lugar errado preta cheia, ausente riscada); **contorno sempre,
  cheio = estado**; fundo pontilhado; números/títulos em Doto (pontos), texto em IBM Plex Mono (28/11/2026, escolha do dono; antes Space Mono, que ele não gostava em negrito e caixa baixa); sem sombras.
- Ícones viram glifos de traço (`GLIFOS` em tema.js, troca as `<img>` …/icon*.png sozinho). **Sem animação de fim** (27/11/2026: `celebrar`
  volta na hora; `.won`, faixa, bandeja de fim e doca sem animação) e fim simples: faixa = ponto verde + texto, bandeja sem a figura,
  doca só com glifo e nome. Pessoas do ranking em bolinhas de traço, sem as cores. Quem carrega ícone com `onload` deve tratar só a 1ª carga (o modo troca o `src` depois; senão vira laço).
- CSS em `comum/minimal.css` (seletores `[data-minimal][data-jogo="x"]`); desenho próprio no JS quando o CSS não basta:
  `jogosMinimal.on()` (Eclipse, Azulejo, Ponto Cruz, Cortado, Brigadeiro, Cordel, Gerânio, Cofre — `mecanismoMin`, Novelo — o fio vira uma linha só). Mexeu num jogo: conferir os dois modos.
- **Revisão de 27/11/2026 à noite** (o dono achou confuso): **só os objetos do jogo levam contorno** (casas, peças, tabuleiro); botões, teclas,
  seletores e etiquetas ficam sem borda, com fundo leve (`--m-tom`); cabeçalho e controles = só ícones; progresso = linha de 2 px; divisórias
  em `--m-hair`. Fundo = textura fina (pontos de .7 px a cada 4 px; no claro `--m-dot` #e8e8e5, quase imperceptível, desde 28/11/2026). Glifos sem moldura. Painel = lista com linha fina entre os jogos, feito =
  ponto verde; barra de abas plana presa embaixo (linha fina em cima, aba atual em tinta com traço vermelho, não encolhe).
- **Pureza (27/11/2026, 19h)**: nada de volume — `minimal.css` tira todo `background-image` (degradês, texturas) dentro da página; só voltam os que
  são informação (5PILA ausente/talvez, erro do Eclipse). Regras do jogo com `#id … !important` pedem seletor com `:is(#id)` para ganhar.
  Cartão do painel = glifo, nome e círculo (sem descrição nem faixa de amigos). Brigadeiro sem giro das formas nem inclinação da assadeira;
  Sanduba com a fatia de cima igual à de baixo; gráfico da semana no fim com barras finas (hoje em vermelho).
  Eclipse: sem estrelas nem brilho no fim (`ceu()` não roda no modo); marcas só em ponto — a sua = ponto cheio, a do jogo = ponto em contorno.
  Cordel: palavra achada = traço reto casa a casa, largura constante (`pintaBloco`; a curva e a borda irregular só no modo normal).
  Sem enfeites (19h40): sem o ícone ao lado do nome no cabeçalho dos jogos, sem a ponta (losango) dos balões da régua do Sanduba,
  Cofre sem a graduação dos discos nem o pontinho do centro.
  Cinzas de apoio (19h50, estavam quase invisíveis): claro `--m-hair` #c2c2bc, `--m-fraco` #a9a9a3, `--m-sub` #66665f; escuro #3d3d3a, #5a5a56, #9c9c96.
  Jogos de fora na doca em tons de cinza.
  Azulejo (opção "A", 20h25): painel montado = só o contorno, com o fundo da página por dentro (esconde a grade); a prévia do arrasto
  tracejada. Selo de feito da doca em verde.
  Com o painel montado, a etiqueta (número + forma) fica na casa dela (a posição é lógica do jogo; 28/11/2026, 22h — antes ia para o meio) e só
  encolhe no lugar, até 82%, o bastante para não encostar no contorno (`tagSVG(c, on, p)`).
  Painel: pílulas de resultado (`.pl`) sem a cor de cada jogo — fundo `--m-tom`, texto em tinta, troféu sem cor.
  Em andamento (03/12/2026, achado do dono): o anel fixo de 25% da pílula (`.pl.leve .si`) saiu — não acompanhava o número e
  ficava pequeno ao lado dele; sobra o número colado ("29/173"), com o denominador em `--m-sub`.
- **Gerânio no painel** (03/12/2026, pedido do dono: o principal é achar as palavras do dia): no minimalista a pílula conta
  só as palavras do dia (`.nAch/.nTot`, "1/65"), com o check quando o dia está completo; os pontos saíram da home e ficam no
  jogo/resultado. O anel automático e o `aria-label` também medem as palavras. O modo normal segue com os pontos ("29/173").
- **Auditoria (27/11/2026, 23h; o dono pediu coerência, menos emoji e traço mais leve):**
  - Tipo: Doto só em título e número grande (nome do jogo, tempo do fim, títulos); a fonte de texto (hoje IBM Plex Mono) no resto, inclusive a linha do dia dos
    jogos (`.gh-meta`), cronômetro, progresso e números pequenos (etiquetas do Azulejo, Novelo).
  - Sem emoji: `semEmoji()` em tema.js troca 🥇🥈🥉 → 1º 2º 3º, 💡 → "dica", ❄️ → "*" e tira os outros; ícone que era só emoji vira a
    inicial num círculo de traço (`.min-ini`).
  - Traço: apoio 1 px, objeto ~1,5 px, seleção/estado ~2,5 px. Ponto Cruz: dado do jogo = contorno + pontos, o seu = só pontos.
    Eclipse sem véu. Cofre sem o aro de fora e com instrução curta. Brigadeiro sem a grade de pontos e Desfazer/Recomeçar só ícone.
    5PILA: linhas que não chegaram = só a linha de baixo da casa. Sanduba: balões da régua só texto. Novelo: só o anel do próximo.
    Cortado: casa fixa em contorno de pontinhos. Gerânio: topo em duas linhas que cabem; começos em texto corrido.
  - Selo dos protetores no painel em traço (verde é "feito"); instrução embaixo do tabuleiro com largura fixa e quebra equilibrada.
- **Cordel** (27/11/2026, 23h50, opção "B"): palavra achada = cápsula em traço fino (60 de largura, casa = 100; letra 42), com folga em volta
  da letra e vão entre palavras vizinhas; sem vermelho (a palavra-chave fica igual às outras). Etiquetas achadas também em traço.
- **Padrão dos tabuleiros** (28/11/2026, pedido do dono, "como no Cortado"): nenhum tabuleiro com contorno por fora; casa = peça com linha
  fina de 1 px (`--m-hair`, `vector-effect: non-scaling-stroke`), canto ~7 px na tela e vão ~4 px (no SVG: `U - 8` e rx ≈ 7 ÷ escala:
  Cortado 16, Azulejo/Novelo/Brigadeiro 14–15, Ponto Cruz 12; Sanduba e 5PILA `border-radius: 7px`). Ponto Cruz: blocos 2×3 com vão maior,
  destaque = fundo em tom, dado do jogo = contorno em tinta (`tabMin`). Brigadeiro: chocolate = casa cheia em tom (`desenhaMin`).
  Novelo: casas `.m-casa`, paredes em traço de tinta. Números do Novelo em Doto (28/11/2026).
- **Eclipse** (28/11/2026): cada região é uma peça própria (`regionPath` com `GAP` 7 e `R_OUT` 20 no modo), contorno em tinta e linhas de
  apoio entre as casas; sem contorno do tabuleiro. A visão geral ("E") saiu em 28/11/2026 nos dois modos (não se mostrou útil): a chave tem só sol e lua, metade cada; pontinhos da
  contagem menores; dica mais curta ("Marca · sua · ∘ do jogo").
- **Espessuras** (28/11/2026, pedido do dono a partir dos círculos do Gerânio): três traços só, em `minimal.css` — `--m-t1` 1 px (apoio:
  casas, divisórias), `--m-t2` 1,2 px (objetos e ícones: círculos do Gerânio, regiões do Eclipse, peças, casas do Sanduba/5PILA, bolinhas,
  marcas), `--m-t3` 2 px (estado e seleção: cursor, casa escolhida, paredes do Novelo, anel de feitos). No SVG sempre em px de tela
  (`vector-effect: non-scaling-stroke`). Ícones de 24 = traço 1,3 (≈ 1,2 px); glifos dos jogos (`GLIFOS`) com traço 1,1. Cordel calcula
  o traço da cápsula para dar 1,2 px na tela.
- **Glifos dos jogos** (28/11/2026): o dono prefere os simples de antes (uma proposta nova inteira foi recusada). Só mudaram Novelo (bola
  com a ponta do fio solta, para não parecer globo), Gerânio (pétalas soltas em volta do miolo) e Brigadeiro (o mesmo desenho, os dois em contorno, com o
  círculo mais baixo, entrando no trapézio).
- **Topo do painel, sem nada** (28/11/2026, 21h40, escolha do dono — substitui a opção "A" abaixo): no minimalista o topo some (`.top-row` e `.dia-linha`);
  a lista começa no alto. O botão do dia (`#diaBtn`, "Tudo feito · Resumo do dia") e o recibo que ele abre saíram do modo (05/12/2026): com tudo feito, o topo fica vazio de verdade. A sequência continua nas Estatísticas.
- **Topo do painel** (28/11/2026, opção "A"): no minimalista só nível e sequência, numa linha — "NÍVEL 6 DE 7" + pontinhos à esquerda,
  chama + sequência à direita (sem ícone e título, data, anel de feitos nem tempo para os novos desafios; a data fica em `.data` no
  `#diaNivel` para o modo esconder). Só na aba Jogos (`body.pagina` esconde o topo nas outras abas; a regra do modo não pode passar por cima). Nomes dos jogos na lista em Doto e em caixa alta. Jogo de fora sem imagem: a inicial num círculo de 30 px dentro da mesma caixa de 46 px dos outros ícones.
- **Bandeja de fim** (28/11/2026): sem a frase do tema no topo (`.fim-title`: "Brigadeiros nas forminhas!", "Cofre aberto!"…); só fica o
  "Não foi dessa vez" do Sanduba e do 5PILA (`.fim-title.perdeu`). A bandeja começa no resultado.
- **Cortado** (28/11/2026): 1º toque = círculo só em contorno (café), 2º = cheio (leite), do vazio para o cheio. Barra de progresso sem a
  bolinha do histórico (aparece só enquanto arrasta, `.prog.scrub`; vale para todos os jogos com a barra).
- **Dois-pontos da Doto** (28/11/2026): o ":" da fonte parece dois "+"; `comum/fontes/doto-dois-pontos.ttf` (feita com fontTools, só o ":",
  `unicode-range: U+003A`, primeira em `--m-num`) desenha só os pontos do meio, medidos na grade da Doto (ponto ≈ .088 em a cada .1 em; números
  nas linhas 0–6 de baixo; os pontos nas linhas 1 e 5, centrados na altura dos números).
- **5PILA, pilas** (28/11/2026): no minimalista os números das pilas (`.cnt`) ficam sem caixa em volta, para se distinguirem das letras.
- **5PILA, teclado** (28/11/2026): letra certa num lugar e no lugar errado noutro (`.key.split`) = metade vermelha, metade tinta (o
  degradê do jogo era apagado pelo modo e a tecla ficava neutra).
- **Ajudas no lugar das cores** (28/11/2026, o dono escolheu tudo): Eclipse — região que já tem a peça do modo fica em tom (`.reg-min[data-e]`;
  contorno vermelho se passou de uma), tracinho na ponta de cada linha e coluna (`.marcas`, cheio = já tem a peça, vermelho = mais de uma) e
  foco ao tocar (linha, coluna e região da casa em tom até ~0,9 s depois de soltar; `ajudasMin`). Ponto Cruz (opção "B") — números em Doto no
  lugar dos pontos do dado (casas, anotações, teclas e o "Como jogar") e, no canto de cada tecla, quantos faltam daquele número (✓ quando fecha).
- **Contraste** (28/11/2026): no modo, `--accent`/`--bad` viram tinta (branca no escuro); botão com `color:#fff` fixo some. Regra em
  minimal.css troca o texto para `--m-bg` (inline `background:var(--bad|--accent)` e, no Sanduba, Enter, bolha "closer", botão do fim).
  Conferir com `proto/contraste.py` (abre cada página e cada bandeja nos dois temas e lista texto com contraste < 1,6).
- **Seletor de dificuldade do extra, classe própria** (01/12/2026): as opções em número usavam a classe `num`, que o Cofre também usa nos números dos discos (`.num { pointer-events: none }`), e o toque não pegava; agora `.gh-lv-num`. Classe nova em componente comum: sempre com prefixo `gh-`.
- **Seletor de dificuldade do extra** (`.gh-lv-pop`, 28/11/2026): no modo `--gh-surface` é transparente; a bandeja flutuante usa `--m-bg`
  opaco com linha fina. Bandeja/menu que flutua sobre o tabuleiro nunca pode herdar fundo transparente.
- **Cores que escapavam** (28/11/2026): variáveis de tinta/apoio dos jogos que o modo não trocava (Sanduba `--miolo`, `--tile-text`,
  `--key-text`, `--tag`; 5PILA `--tecla-*`; Novelo `--wall`, `--btn`; Eclipse `--dot`, `--ring`; Azulejo `--tag-*`; Ponto Cruz `--num`, `--fio`…;
  Cortado `--sign`) viram neutros no fim de minimal.css. Sanduba: fileira-limite (`.bound`) = casa cheia em tinta (era creme com letra marrom).
  Conferir com uma varredura das cores pintadas (croma > 9, fora o vermelho) jogando uma partida, nos dois temas.
- **Botões** (28/11/2026, fim de minimal.css): primário (confirma: Enviar, Enter) = cheio em tinta; secundário e teclas = `--m-tom`, sem
  borda (teclas de letra com canto de 8 px); ferramentas (desfazer, recomeçar, dica, ajuda) = só ícone; escolhido num seletor = pílula em tinta;
  vermelho nunca em botão, só estado (casa atual, seleção, agora); desabilitado = mesma forma, apagado. Exceção escolhida pelo dono: o modo
  escolhido do Eclipse segue com contorno vermelho.
- **Estatísticas e Ajustes** (28/11/2026, opção "B"): no minimalista, grupos e cartões (`.set-grupo`, `.gelo-card`, `.card`) sem caixa, só linha
  fina em cima e embaixo, como a lista de jogos; números do topo (`.tile`) em `--m-tom`; chave ligada (`.set-sw`) cheia em tinta, sem vermelho. Chave menor (28/11/2026): faixa de 40 × 22 px e o quadrado com a altura da faixa, dividindo o contorno com ela (desligada = quadrado em tinta à esquerda; ligada = faixa em tinta e o quadrado vazado à direita).
- **Gráficos das Estatísticas** (28/11/2026, opção "A"): no minimalista barras retas (sem canto); valor comum em `--m-fraco`, dia completo e recorde em tinta,
  não jogou = linha fina, protegido = quadradinho vazado; vermelho só na barra/casa escolhida (a do dia mostrado embaixo; ao abrir, hoje), `--st-sel`.
  Calendário em escala de tinta. Jogos do dia escolhido: feito em tinta, que falta apagado (sem fundo). Texto "Em destaque = recorde" (era "Verde").
- **Estatísticas, legibilidade** (01/12/2026, escolha do dono entre prévias — a "B", só no minimalista): dia escolhido em duas colunas com
  quadradinho de estado (cheio = feito, vazado = falta); seletor dos jogos sem o apagado (saem `opacity .55` e grayscale) e escolhido com
  traço vermelho de 3 px embaixo; escala no gráfico de atividade (total no topo, metade no meio, 0 na base, coluna de 20 px à esquerda) e
  legenda feito/parcial/nada em quadradinhos (`.st-leg`); protetores em quadradinhos cheios/vazados no lugar do `*`; legenda do calendário
  só com quadradinhos; "Outros jogos" segue o mesmo controle de período (7 dias em barras de 22 px, 30 dias em barras finas, 12 semanas
  com uma barra por semana) e o resumo (média · dias / melhor) é sempre da mesma janela. Só o modo minimalista:
  o normal ficou igual (conferido pixel a pixel). O CSS está no `index.html` (é a página do painel) e `renderDayBars`/`renderExterno` só
  mudam quando `jogosMinimal.on()`.
- **Ranking** (28/11/2026, aprovado com prévia): no minimalista `.gc`, `.ldB`, `.ml`, `.inv` sem caixa (linha fina em cima); a sua linha
  (`.r.eu`, `.ldB .p.eu`) em `--m-tom`, não avermelhada; barras da semana = linha de 2 px em tinta; sem coroa; emoji que fica junto de número ou
  texto vai num `<span class="emj">` (o modo esconde: "🥇8" → "8", "💡 dica" → "dica"); Pessoas com o duelo na linha de baixo; "Editar grupo" em `--m-tom`.
- **Faixa de fim** (28/11/2026): no minimalista igual em todos os jogos (`.done-bar` e `.gh-fim-bar`): só o número em Doto ("3:15", "7/10",
  Brigadeiro "10/9" como na home) e embaixo "Resultado de hoje" (extra: "Extra · jogar outro"); `faixaMin()` em tema.js reescreve o texto;
  sem a pílula de posição no grupo (`.fim-pos`) na faixa.
- **Aviso do tempo de fora** (`#fora`, 28/11/2026, opção "A"): no minimalista, faixa de ponta a ponta presa acima das abas, tempo grande em
  Doto e o nome do jogo embaixo, Descartar e Registrar em `--m-tom`; a contagem fica no botão que acontece sozinho (Registrar; Descartar quando foi tempo demais),
  que enche de tinta da esquerda para a direita em 7 s, como o aviso do Waze (`button.auto`, `data-t`); sem ícone, sombra nem vermelho.
- **Estética quadrada** (28/11/2026, o dono escolheu tudo): no minimalista nada tem canto arredondado — botões e teclas, pílulas e seletores,
  bandejas e blocos, casas dos tabuleiros e botões redondos (fechar, compartilhar, convidar, os do Gerânio). Regra geral no fim de minimal.css;
  `quadra()` em tema.js zera rx/ry dos `<rect>` dos tabuleiros (não dos ícones); Eclipse (`R_OUT` 0) desenha reto no modo; o Cordel ficou com a trilha (abaixo). Continuam círculos só as formas de estado: avatares, bolinhas de feito/estado, pontos (`i` vazio). Peças também quadradas (28/11/2026, pedido do dono):
  Gerânio = 7 quadrados colados em tijolo (coluna do meio com 3, laterais meio deslocadas; só flores de 6 pétalas — as de 5 seguem em círculo) e tocar
  não mexe nem pinta a peça, só vibra; Cortado (café/leite) e Novelo (números, anéis) via `quadraPecas()` em tema.js, que troca esses `<circle>` por `<rect>`.
  Isto substitui os cantos de ~7 px do "Padrão dos tabuleiros" e os 8 px das teclas, no minimalista.
- **Cordel, palavra achada** (28/11/2026, opção "A", depois do bloco quadrado que deformava as diagonais): no minimalista só uma linha fina
  (1,2 px) ligando as letras vizinhas da palavra, parando antes de cada letra (`pintaBloco`); o arrasto (`#selLk`) também em linha fina. Substitui a cápsula.
- **Feito dos jogos de fora** (28/11/2026): no minimalista o `.check` da lista de fora é o mesmo círculo dos jogos da casa (22 px, anel
  apagado quando vazio; cheio em verde com ✓ branco quando feito), no lugar do ponto.
- **Doca: feito** (27/11/2026): o selo ✓ ficava cortado pela fileira que rola (que recorta também em cima); agora a fileira tem 3 px de folga em cima e o
  selo fica dentro dela (normal). No minimalista, feito = bolinha verde de 14 px com ✓ no canto do ícone (28/11/2026; só o ponto parecia notificação não lida).

- **Revisão de 28/11/2026, 22h** (o dono aprovou os 7 itens, fim de minimal.css): (1) sem a linha do dia (`.gh-meta`) nos jogos — volta só no jogo livre
  (`html.gh-livre`, posto por comum/proximo.js); o toque longo (~1 s) no nome do jogo (`.gh-brand`) liga/desliga o jogo livre, sem recarregar a página — no iPhone o toque cai no
  label da vibração dentro do link (`label[data-haptic-trigger]`), que o gatilho em comum/proximo.js aceita (23h10: antes recusava todo label);
  (2) ferramentas só com ícone também no Ponto Cruz (Apagar, Desfazer, Anotar) e no Brigadeiro; (3) contadores "N/M": Cordel "0/7", Brigadeiro "0/9";
  (4) Gerânio numa linha só (0/78, barra, pts e seta; o toque abre e fecha as achadas, `.rk2` e `.achadas` escondidos); (5) Sanduba sem os rótulos "Tentativas" e
  "Letras possíveis" (a fileira das letras ficou, 21h55; a classe `.kb-key.fora` existe, sem estilo); (6) 5PILA: "Limpar cores" só com alguma cor pintada (`:has`, o espaço
  fica); (7) Brigadeiro sem as forminhas (`#cups`) embaixo do tabuleiro.

- **Cofre minimalista sem o furo do centro** (28/11/2026, pedido do dono: anéis se confundiam no toque; **substituído em 10/12/2026** pelos cilindros do Cofre): o eixo vira um disco cheio de 0 a `RE` 56 e os
  discos que giram vão de `RE` a `R1` 182 (sem aro; risquinhos dos raios até 197) — `faixa()` e `anelEm()` tratam o modo (`MINI`); anéis bem mais largos
  (3 discos: 63 em vez de 47; 5 discos: 31,5 em vez de 28).

- **Sanduba, régua** (28/11/2026): no minimalista o número do lado mais perto (`.bubble.closer`) sumia (texto na cor do fundo sobre fundo transparente);
  agora os dois em texto simples, na cor da tinta (22h: o dono não quis o número em caixa). Fatias do sanduíche (`.bound`) só em contorno, sem
  preenchimento (substitui a "casa cheia em tinta" de "Cores que escapavam").

- **Azulejo, etiquetas** (28/11/2026, 22h): no minimalista os números em Doto e as formas com cantos retos (cruz com `r` 0, retângulo com `rx` 0 em `tagSVG`).

- **Gerânio, dicas** (28/11/2026, 22h15): no minimalista o texto da opção escolhida em Resumo | Grade (`.modo`, e o `#theme-seg` do 5PILA) na cor do
  fundo (estava branco sobre a pílula branca no escuro); quadradinhos por tamanho de canto reto e vão de 2 px; o tamanho só com o número ("4").

- **Gerânio, régua sem os pontos** (02/12/2026): no minimalista o "139 pts" sai da régua (fica só o `23/63`,
  a barra e a seta) e vai para o cabeçalho da bandeja — "23 de 63 · 139 pts" no Resumo/Grade e
  "23 do dia · 2 raras · 139 pts" no Achadas. Os começos do pé ganham respiro (vão de 2/10 para 6/12 e
  padding 8/12/10). No normal, a régua e a bandeja ficam como estavam.

- **Bandejas e overlays acessíveis** (02/12/2026): os `.modal` dos jogos (Como jogar, Ajustes, fim,
  limpar) agora têm `role="dialog" aria-modal="true"`; os botões que os abrem (ajuda dos jogos,
  "Gerenciar jogos", "Exportar/Importar progresso" e o menu do grupo) têm `aria-haspopup="dialog"`.

- **Gerânio, bandeja em três abas** (02/12/2026, opção "A" escolhida com prévia): no minimalista o seletor da bandeja tem
  **Resumo | Grade | Achadas**. Resumo e Grade são as dicas de sempre (tamanhos, letra inicial e, no Grade, os começos);
  Achadas é a lista das palavras achadas + "Ontem" numa página própria, sem as dicas em cima. Um controle só, sem aba
  dentro de aba; a escolha continua em `girassol:modo-dicas` e a bandeja volta na mesma aba. No modo normal continuam
  só Resumo | Grade (conferido pixel a pixel; a única diferença é a barra de rolagem, ruído de captura). A tela do jogo
  e os começos do pé não mudaram. O `.modo` no minimalista tem `grid-template-columns: repeat(3, 1fr)`.
  O **cabeçalho fica acima do seletor em todas as abas** (inclusive Achadas), para o seletor não pular de lugar;
  no minimal o texto é "Faltam N palavras" (sem "do dia") e o `.lista h3` usa `display: flow-root` — sem isso o
  `em` flutuante (o "23 de 63 · 139 pts") encolhia o `.modo` (211 px em vez de 346 px). O seletor fica sempre no
  mesmo x/y/tamanho entre Resumo, Grade e Achadas.

- **Eclipse sem legenda** (28/11/2026, 22h20): no minimalista o `#tip` embaixo do seletor sol/lua some (quem usa o modo já sabe jogar).

- **Sem instruções na tela** (28/11/2026, 22h20, regra do dono: "o modo remove tudo o que é desnecessário da UI; o Como jogar basta"): no minimalista
  `jogoVeterano()` devolve sempre true (tema.js), a linha de baixo do tabuleiro (`#tip`) de Azulejo, Novelo, Cofre e Cortado só aparece com aviso de erro
  (`.warn`; a contagem "Faltam N casas" repetia a barra; o espaço fica reservado) e as legendas dos gráficos das Estatísticas ficam vazias (`LEG()`;
  a linha mostra o valor da barra tocada). Cordel sem o contador "0/7" (`#tip`; as etiquetas já contam). Avisos de erro e de acontecimento (palavra achada, travou, etc.) continuam.

- **Vermelho = atividade** (28/11/2026, 22h30, ideia do dono, como o cursor dos jogos de palavras): no minimalista a linha do Cordel enquanto é desenhada
  (`#selLk`) e o ponto que o dedo arrasta no Novelo (`.head`) ficam em vermelho.

- **Regra do vermelho** (28/11/2026; revista em 10/12/2026): no minimalista vermelho = **agora** (cursor, arrasto, seleção, aba
  atual, barra escolhida, lâmpada de dica). **Certo/feito = verde**, nunca vermelho: **um verde só por tema** (`--m-ok`: escuro no
  claro, claro no escuro) para texto, traço, contador e cheio; o cheio leva o conteúdo na cor do fundo (`--m-bg`) e `--m-ok-bg`
  ficou só como apelido antigo. **Erro nunca é vermelho**: vira forma em tinta — Eclipse: casa com hachura e contorno tracejado,
  região com peça demais tracejada (`--m-t3`), tracinho da linha/coluna listrado; Azulejo: painel que não bate com pesponto tracejado grosso;
  Cortado: sinal violado mais grosso e o quadradinho com contorno pontilhado (`.sg-bg:has(+ .sg.bad)`); Sanduba: palpite errado em tinta.
  Cofre: raio fechado (normal) e linha fechada (minimal) em verde, sem véu vermelho. Novelo: contorno do próximo número em vermelho,
  pulsando (22h58, pedido do dono; `m-pulsa`), e o ponto arrastado também vermelho. A regra da chave "Jogo livre" (`.gh-free`, escondida
  desde o toque longo) saiu do minimal.css.
- **Auditoria do verde** (10/12/2026): Azulejo — prévia válida (`.prev.ok`, traço) e selo (`.prev-badge.ok`, fundo) em verde;
  Sanduba — `--good` (vitória, linha e sanduíche) em verde e `--bad` em tinta; Gerânio — palavra achada/rara/pangrama em verde, a
  letra/palavra de agora continua em `--acc` vermelho; 5PILA — contador e legenda de "certas" e barra vencedora em verde, cursor e
  seleção vermelhos; raiz `--good`/`--ok` = `--m-ok` e `--bad` = tinta (rede de segurança). Painel: o anel do líder do ranking era
  vermelho e virou tinta — vermelho só para agora/ativo/seleção.
- **Um verde só** (10/12/2026, achado do dono: no 5PILA a metade `#48e08a` da tecla dividida ficava ao lado da tecla certa
  `#178a4f` e o contador verde-claro encostava na casa verde-escura — "estão MUITO diferentes"): o minimalista passou a ter **um
  verde por tema** — `#0d6b38` no claro e `#48e08a` no escuro — para texto, traço, contador e cheio. O cheio (casa certa, linha
  vencida, tecla, selo do painel e da doca) pinta o conteúdo com `--m-bg` (preto no escuro, branco no claro), inclusive o glifo
  do ✓; `--m-ok-bg` virou apelido de `--m-ok`. No claro o verde ficou mais escuro (5,9:1 no texto; antes `#138a49` dava 3,9:1).
- **Sanduba e 5PILA, mesmo jeito de digitar** (10/12/2026, pedido do dono: os dois "seguem UI e lógicas similares"): a ficha de agora
  é a mesma nos dois — contorno vermelho de 2,2 px (no normal, o acento do jogo) e um **cursor piscando** de 2 × 46% dentro dela
  (Sanduba ganhou o cursor; a animação `sandoCaret`/`caret` é das poucas que o minimalista deixa passar, junto com `.tile.cursor`).
  O teclado fica sempre vivo: letra, apagar e ENTER não desabilitam com a linha cheia ou vazia — confirmar cedo mostra o aviso
  ("Escolha uma letra para cada espaço." no Sanduba, "Faltam letras" no 5PILA) e treme a linha, como já era no 5PILA. Corrigido também
  o `.tile.correct` do 5PILA que ficava em tinta (o `--accent` do minimalista é tinta) e o `.tile.cursor` que perdia para a regra
  da casa vazia (especificidade): agora só "certo" é verde e só "agora" é vermelho nos dois.

- **Jogo livre sem "Jogar outro"** (28/11/2026, 22h40): a linha "Jogar outro · nível X" embaixo do tabuleiro terminado (`atalhoExtra`, comum/proximo.js)
  não aparece mais (nos dois modos); a linha do topo do jogo livre já tem a dificuldade e o "sortear outro".

- **Novelo e Azulejo sem a barra de baixo** (28/11/2026, 22h55, pedido do dono: jogos rápidos, recomeçar é fácil e o progresso se vê no tabuleiro):
  no minimalista `#controls` (desfazer, progresso, recomeçar) some durante a partida; volta só como faixa de fim (`#controls.done`).

- **Pacote de 29/11/2026** (o dono aprovou tudo): (1) Brigadeiro: deslizar o dedo no tabuleiro inclina (nos dois modos; `#stage`, ≥ 28 px); no
  minimalista as setas somem e ficam só Desfazer e Recomeçar nos cantos; (2) Cofre sem a barra de baixo durante a partida, como Novelo e Azulejo;
  (3) cronômetro (`#timer.gh-pill`) escondido no minimalista (visibility: o cabeçalho não muda); o tempo aparece na faixa de fim; (4) protetores
  nas Estatísticas só com ícones e número (`.gl-tx small` escondido); (5) bandeja de fim: `subMin()` em tema.js tira "#N", "nível X de 7" e "N palavras"
  da linha `.fim-sub` (fica "sem dica", "mínimo 9"…), fechar e compartilhar só ícone; (6) Doto offline: o sw.js guarda as respostas de
  fonts.googleapis.com / fonts.gstatic.com num cache próprio que não é apagado a cada versão (`FONTES`, "fontes-externas-v1"). Baixar a Doto para
  `comum/fontes` não deu: a rede do ambiente e a do Mac bloqueiam o GitHub/Google Fonts (403 no proxy). Estados de erro (Eclipse, Cortado) conferidos. (7) Gerânio sem o
  número junto de cada letra (`.flor .cnt`; e desde 30/11/2026 sem a ★N dos pangramas no miolo, `.flor .pgc`; repetia as pílulas de começos, que o dono usa e ficam).

- **Doca só na bandeja de fim** (30/11/2026, pedido do dono, nos dois modos e em todos os jogos): a tela do tabuleiro terminado fica só com a faixa de resultado; a doca (início + outros jogos) mora no pé da bandeja (`.fim-foot`, `comum/proximo.js`). Substitui a doca "embaixo da faixa de resultado" do Fim de partida (opção "C"). Jogo livre segue com Início/Jogar outro.
- **Bandeja de fim, espaçamentos** (30/11/2026, pedido do dono): no minimalista a linha pequena some e as margens negativas do recorde e da semana colavam no tempo; agora 16 px do tempo ao próximo bloco (recorde ou semana/grupo), recorde em texto simples numa linha (sem linha em cima, troféu à esquerda), 16 px do recorde ao bloco (fim de minimal.css).
- **Bandeja de fim, linha de baixo** (29/11/2026, pedido do dono): `subMin()` também tira o tamanho do tabuleiro (Azulejo, Novelo, Cortado "7×7"; Cofre "N discos"), a data do Sanduba ("29 nov") e "sem dica" (o normal; "com dica" fica). Ficam o que é resultado: giros do Cofre, "mínimo 9" do Brigadeiro, tentativas do Sanduba/5PILA (a bandeja deles mostra a palavra, não o número), "Jogo livre". Linha vazia some (`.fim-sub[data-min=""]`).

- **Pílulas do painel** (30/11/2026, pedido do dono: cronômetro grande perto do ✓): no minimalista os ícones dentro de `.pl` e do tempo dos jogos de fora (`.row .tx`) usam grades próprias de 7 × 7 (`pl-checar`, `pl-cronometro`, `pl-fechar` em `ICO`; `iconesMin()` troca quando o ícone está numa `.pl` ou `.row .tx`), com 14 px, mesma altura e base; cronômetro = círculo de 5 com ponteiro e botão em cima.
- **Balão da dica** (`.dica-balao`, comum/dica.js, 30/11/2026, pedido do dono: ficava sem fundo e com o botão amarelo): no minimalista bandeja opaca em `--m-bg` com linha de 1 px em `--m-fraco`, canto reto, sem sombra nem animação, texto em IBM Plex Mono; "Agora não" em `--m-tom`, "Usar dica" cheio em tinta (44 px de altura, dividem a largura); lâmpada pronta sem o amarelo.
- **Bandeja de fim no jogo livre** (30/11/2026, pedido do dono, nos dois modos e em todos os jogos): só o resultado e o pé (início · Jogar outro). `html.gh-livre .modal.fim` esconde figura, recorde (`.fim-rec`), semana, grupo, posição e compartilhar (fim de cabecalho.css). Brigadeiro, Cordel e Ponto Cruz mostravam "#N" e a semana do desafio do dia no jogo livre; agora "Jogo livre · nível N de 7" e sem semana (`teste`).
- **Doca na bandeja de fim sem linha** (01/12/2026, pedido do dono): no minimalista a doca dentro de `.modal.fim` não tem a linha em cima (o bloco da semana/grupo já separa); a linha cheia de navegação fica só na barra de abas.
- **Ícones em pontos** (29/11/2026, opção "A" do dono): no minimalista os glifos dos jogos são grades de 11 × 11 (`PX` em tema.js) e os ícones de controle
  (voltar, desfazer, recomeçar, dica, ajuda, fechar, compartilhar, abas, Ajustes, setas, botões do Gerânio, teclas do Sanduba…) grades de 9 × 9 (`ICO`),
  um ponto redondo por casa (raio 44% do passo), como a Doto. `iconesMin()` reconhece cada ícone por um pedaço do próprio desenho (`ICO_M`) e troca no
  lugar (`svg[data-px]`; ícone novo: pôr a grade em `ICO` e a assinatura em `ICO_M`). Escala única: ícones de controle sempre com 20 px (barra de abas 22),
  passo ≈ 2,2 px, o mesmo dos glifos na lista. Ficam como estavam: peças e figuras de jogo, demos do "Como jogar", o ✓ dentro do círculo de feito.
- **Brigadeiro, ícone em pontos** (03/12/2026, pedido do dono: o círculo parecia voar e o copo ficou estreito): a grade
  `PX.brigadeiro` dá o volume ao doce (9 pontos de largura, 5 linhas) e abre a forminha 1 ponto para cada lado — borda de
  11, corpo de 9 e fundo de 7 —, com a borda cortando a base do círculo; o doce fica dentro do copinho e é o que domina.
  O glifo de traço (`G.brigadeiro`) segue como estava.
- **Peças e sinais em pontos** (29/11/2026, pedido do dono: "varredura em tudo"): `pontilha()` em tema.js troca figuras dos tabuleiros por pontos
  com o mesmo passo da tela (2,25 px; mede a escala com `getScreenCTM` e amostra a forma com `isPointInFill`/`isPointInStroke`). A figura fica
  escondida (`[data-pxf]`) e um `<g class="pxf …">` com as mesmas classes recebe os pontos. Lista `PXF`: Brigadeiro doce (contorno; cheio e vermelho
  quando chega) e forminha (pontos sobre o próprio contorno a cada dois passos, por `getPointAtLength` — a amostra pela grade fazia escadinha e o losango sumia), Cortado café (cheio), leite (contorno) e sinais = × (traço), Azulejo etiquetas
  (contorno) e as formas do contador (cheias). Eclipse: sol e lua viram grades de 9 × 9 nos próprios `<symbol>` (`jogosMinimal.pontos`/`grade`); as marcas também (a sua = cruz cheia de 3 × 3, a do jogo = anel de 3 × 3). Cadeado da régua do Sanduba em `ICO` (`iconesMin()` não pula mais o que está dentro de `[data-tabuleiro]`: a régua do Sanduba fica lá; a assinatura já basta).
  Os "✕" das bandejas e o "⌫" do 5PILA viram o ícone em pontos. Peça nova num tabuleiro: pôr o seletor em `PXF`. Sinais do Cortado (modo `traco`, 30/11/2026): pontos ao longo de cada risco (um por passo, pontas incluídas, sem repetir no cruzamento do ×), não pela grade — o modo fixa o traço em 1,2 px com `!important` e a grade não achava o "="; sinal violado = pontos maiores.
  Linhas de ligação em pontos (29/11/2026): Cordel — palavra achada (`pintaBloco`, canvas) e asterisco das casas bloqueadas (`pintaEstrela`) em
  pontos no passo de 2,25 px (calculado com `g.getTransform()` e o devicePixelRatio), e o arrasto (`#selLk`) com `stroke-dasharray: 0 passo`
  e ponta redonda; Novelo — o fio (`.fio-min`) do mesmo jeito. Paredes do Novelo, linhas das casas e regiões ficam em traço (estrutura).
- **Feito em quadrado** (29/11/2026, pedido do dono): no minimalista o marcador de feito do painel (jogos da casa `.badge.auto` e de fora `.row .check`, 22 px) e o selo da doca (`.dk-j.ok`, 14 px) são quadrados: vazio = contorno de pontos em `--m-fraco`; feito = quadrado cheio em verde com o ✓ em pontos na cor do fundo (máscaras SVG no fim de minimal.css). Substitui o círculo de "Feito dos jogos de fora" e a bolinha da doca.
- **Abas Ranking, Estatísticas e Ajustes** (29/11/2026, pedido do dono: "mais cuidado visual"): ícones que faltavam em `ICO` (sino refeito, enviar,
  convidar, sair/entrar, criar grupo, troféu cheio, lâmpada, cronômetro, info, lixeira, e-mail, ✓); Escuro = disco cheio de pontos (a lua parecia
  um "C"); setas das listas (`.set-btn::after`, `.gelo-card::after`) e da semana (`.wk .ar`, texto "‹ ›") em pontos por máscara; pessoas
  (`.av`, `.av2`, `.pf-av`, `.amg i`) = disco de pontos em `--m-fraco` com a inicial em Doto, sem contorno nem cor própria (anel do fundo separa as
  sobrepostas; quem lidera ganha anel em tinta); ícone que era emoji (`.min-ini`) = inicial em Doto sobre quadrado de pontos (o nome vem de
  `data-nome`, posto em `rkIcone` e `iconHTML` — antes pegava "tempo aprox." e saía "T"); imagens dos jogos de fora em cinza; nomes dos jogos
  (`.gc .h b`, `.hrow .nm`) e números do topo das Estatísticas (`.tile .v`) em Doto; menu do grupo (`.ia-acao`) = área de pontos sem caixa e
  "Sair do grupo" em tinta (vermelho não marca perigo).
- **Teclados em Doto** (29/11/2026, pedido do dono): `.kb-key` (Sanduba), `.key` (5PILA) e `.gh-kb button`.
- **Gerânio, pétalas** (29/11/2026, pedido do dono): no minimalista as letras de fora são área de pontos (`pattern#mTxFlor`, passo acertado em `fit()` para 4 px na tela), sem contorno e com um vão de 3 unidades entre as peças; o miolo segue cheio.

- **Pontos = área** (29/11/2026, opção "B" do dono; substitui o "fundo pontilhado" da página): o fundo da página é liso (`--m-bg`); a textura de pontos (`--m-tx`: ponto .8 px a cada 4 px, claro #d6d6d2 / escuro #2c2c2a) só marca áreas — cada item das listas do painel (vão de 6 px no lugar das divisórias pontilhadas, texto 12 px para dentro), grupos de Ajustes (um bloco por grupo), cartões das Estatísticas, blocos do Ranking (`.gc`, `.ldB`, `.ml`, `.inv`, `.nj`), blocos da bandeja de fim (`.fim-semana`, `.fim-grupo`) e o fundo dos tabuleiros (`[data-tabuleiro]`, menos a `.rodape` do Gerânio; Cofre e Eclipse num retângulo em volta). Regra: pontos = área, `--m-tom` = botão/tecla, linha cheia = navegação. O pontilhado `--m-pt` ficou só onde não há área.

- **Aba atual** (29/11/2026, pedido do dono): o traço vermelho ficava sob a linha de cima da barra e o `overflow: hidden` cortava; agora 3 px × 28 px colado embaixo da linha (`top: 0`).

- **Sem animação nem espera** (29/11/2026, pedido do dono): no minimalista uma regra no fim de minimal.css tira toda `animation` dentro do `<body>` (pulos, entradas, brilhos, giros), menos as que dizem algo: cursor piscando (5PILA `.tile.cursor::after`, Gerânio `.cur`), tremida de erro (`.shake`, `.treme`), o toque do Novelo (`#piscada`), o próximo número do Novelo (`.next-ring`) e a contagem do aviso de fora (`button.auto`). Bandejas sem transição. A espera antes da bandeja de fim usa `fimEspera(ms)` (tema.js: 0 no modo) em todos os jogos; Sanduba sem o voo da fatia (`semAnim`, o palpite entra na hora) e 5PILA sem `pop`/`bounce` e sem os 500 ms. Bandeja abre em ~50 ms depois do Enter. O Brigadeiro mantém os 300 ms antes do fim (é o doce terminando de rolar). Animação nova num jogo: conferir se ela informa algo; se não, a regra já a tira.

- **Doca: jogo de fora sem imagem** (29/11/2026): a inicial ficava vazia (`semEmoji()` pegava o próprio `.px-ic` como nome; agora procura `.nm/.name`, depois `small`) e o ícone encolhia para 28 px, subindo o nome. No minimalista a caixa fica com 44 px como as outras e a inicial vai num quadro de 28 px por dentro (`::before`; quadrado pela estética, como na lista do painel). Gerânio: no minimalista a 2ª linha da bandeja (#N · nível) sai; fica só "Extra"/"com dica" quando houver.

- **Sanduba, teclado contextual** (29/11/2026, pedido do dono): no minimalista a fileira de letras possíveis (`.letters-panel`) some; a tecla da letra fora do intervalo do próximo espaço fica apagada (`.kb-key.fora`: sem fundo, texto em `--m-fraco`, como a ausente do 5PILA) e continua digitável.

- **Ícone da tela de início no modo** (30/11/2026, opção "A1" do dono): `apple-touch-icon-minimal.png` = o glifo do painel em pontos (quadros
  de 4 pontos, vão de 1, o de cima à direita cheio em vermelho) sobre preto; `tema.js` troca o `apple-touch-icon` do painel quando o modo está
  ligado. O iPhone só lê o ícone ao instalar: para trocar, abrir `…/puzzle-tracker/?minimal=1` no Safari (o parâmetro liga/desliga o modo e
  some do endereço), adicionar de novo e importar o backup (cada atalho tem a própria memória; apagar o atalho apaga os dados dele).

- **Linhas pontilhadas** (29/11/2026, pedido do dono: "como os pontos da Doto"): no minimalista as divisórias viram fileira de pontos redondos
  (`--m-pt`, 1,5 px a cada 2,5 px em `--m-fraco` — opção "A" do dono, 29/11/2026, mais fino; antes 2 a cada 3 e, no começo, 5 px, feita com background e 3 ids para vencer a regra da pureza): lista de jogos (`.row`, `.app`), grupos de Ajustes e cartões das Estatísticas (em cima, embaixo e entre linhas), blocos do Ranking, `.nj`, aviso do tempo de fora
  e blocos da bandeja de fim (`.fim-semana`, `.fim-grupo`). Linha nova de lista no modo: usar `--m-pt`, não `border`. Navegação (barra de abas, doca) fica com linha cheia de 1 px em `--m-fraco` (29/11/2026, pedido do dono: elemento de UI importante merece divisão sólida; pontilhado só entre conteúdos).

- **Ilustrações do "Como jogar"** (02/12/2026, o dono achou o vazamento no Brigadeiro): as demos dentro das bandejas
  usam o mesmo desenho do tabuleiro no minimalista. Brigadeiro: doce em contorno (`m-doce`) e forminha tracejada
  (`m-forminha`), sem o gradiente marrom nem as cores; Cortado: `.b-bg` transparente (o papel creme do modo normal saiu);
  Cruzadinha: os dados do exemplo ficam em `--m-tom`, como os botões (`#dados button`); Novelo: o exemplo ganhou as
  casas em traço (`m-casa`). Demais jogos já eram minimalistas por classe.

- **"Como jogar" curto no minimalista** (02/12/2026, pedido do dono): cada jogo tem um texto curto (`.ajuda-min`) que
  só aparece no modo; o texto completo (`.ajuda-full`) fica para o normal. O curto mantém só a regra básica, sem as
  referências lúdicas do tema, sem dificuldade/níveis e sem jogo livre; a ilustração (demo) e os créditos continuam.
  O `.ajuda-min` é escondido no normal pelo `comum/cabecalho.css`; o `minimal.css` mostra ele e esconde o `.ajuda-full`.
  O normal fica igual (o texto completo e a ordem de antes). 5PILA e Sanduba ganharam apoio visual no curto: as três
  legendas do 5PILA (contagens e marcação, com as cores do modo; a frase "5 pilas" fica no normal via `.sem-min`)
  e um diagrama do intervalo do Sanduba (`.ajuda-demo`, as mesmas bolhas/linha/ponto do tabuleiro). O botão "Jogar"
  saiu das bandejas de ajuda — o ✕ e o fundo fecham. As células da legenda do 5PILA têm `flex:none; width:32px`
  (a base `.count-cell` é `flex:1`; o rótulo longo da "posição errada" encolhia a célula a 0 e ela ficava sem o quadrado).

- **`:not(#_)` no minimalista — o que pode e o que não pode sair** (02/12/2026): cada `:not(#_)` vale
  **1 id** de especificidade, e vários são load-bearing. Saiu tudo o que estava escopado **por jogo**
  (140 ocorrências, 465 → 325): no claro sempre deu 0 px, mas no escuro Sanduba e Eclipse quebraram
  porque `:root[data-theme="dark"]` do jogo empata em (0,2,0) com `[data-minimal][data-jogo=…]` e
  alguns `<style>` do jogo vêm depois do `minimal.css` — o empate fica com o jogo. Nas 13 regras de
  **variáveis** (`--tile`, `--veil`, `--petala`…), o prefixo `html` resolve: (0,2,1) > (0,2,0). Ficam
  de propósito os 191 do painel e os 132 globais; remover esses quebra barras/ícones/pílulas.
  Regra prática: nunca remover em bloco; medir no **escuro** também, com service worker limpo
  (`unregister()` + `caches.delete`), senão o cache devolve a versão antiga e o diff mente.

- **Regressões que a remoção de `:not(#_)` revelou** (02/12/2026, achadas pelo dono no Sanduba e no Gerânio):
  a captura do **estado inicial** não pega o que só aparece depois de jogar. Três casos e o conserto:
  - `:is()` com seletor de **tipo** conta o tipo na especificidade. `:is(.kb-key.kb-enter, .bubble.closer,
    .end-actions button.primary)` = (0,4,2) passou a vencer `.bubble.closer` (0,4,1): a bolha do número mais
    perto do Sanduba ficava com a cor do fundo (`--m-bg`) e **sumia** no claro e no escuro. `.bubble.closer` saiu
    do `:is` (o bubble já é transparente com tinta desde 28/11).
  - `.cnt:not(.empty)` (0,4,0) vencia a regra "sem caixa" das pilas do 5PILA (0,3,1) e a caixa voltava depois
    do 1º palpite. A regra "sem caixa" agora inclui `.cnt:not(.empty)`.
  - A **pureza** (`background-image: none !important` com 2 ids) vencia as exceções informativas que perderam
    o `:not(#_)`: sumiam o traço do 5PILA **ausente**, as listras do **talvez** e da **tecla dividida**, a
    hachura de **erro do Eclipse** e as marcas "mais". A pureza virou `:where(*)` (0 ids): as exceções
    `!important` voltam e os degradês normais dos jogos continuam cortados (importante vence normal).
  - **Gerânio preso**: `finished = saved.done && pleno()` mantinha um dia com **todas** as palavras sem o ✓ se
    o `done` salvo fosse falso (estado de antes de 28/11). Agora `finished = pleno()` no `setup`; o `persist()`
    seguinte grava `done: true` e o painel mostra o ✓. Testado com 63/63 e `done: false`.
  Ao mexer em `minimal.css`, testar também **depois de jogar** (palpite, seleção, erro), não só a tela inicial.

- **Título do jogo em `<h1>`** (02/12/2026): o nome no cabeçalho era `<b>`; agora é `<h1>` em todos os jogos (um por
  página, para a varredura de títulos). O CSS continua em `.gh .gh-brand h1` (margem 0), inclusive no minimalista;
  conferido pixel a pixel no modo normal, claro e escuro.

- **Setas da semana no minimal** (02/12/2026, achado do dono: a esquerda apontava para a direita): o id `rkAnt` virou
  `rkAntD`/`rkAntS` e a regra da seta esquerda não casava; além disso o default `.wk .ar` tinha `:not(#_):not(#_)`
  (2 ids) e vencia a regra especial (1 id). O default perdeu o `:not` e a especial passou a valer; a seta anterior
  aponta para a esquerda e a próxima para a direita (as duas semanas, Hoje e Semana).

- **IDs únicos no DOM** (02/12/2026, dívida invisível): os galhos que só existem um por vez tinham ids repetidos.
  No painel, o Ranking tem `rkAntD`/`rkProxD`/`rkHojeD` (Hoje) e `rkAntS`/`rkProxS`/`rkHojeS` (Semana); os sheets de
  grupo, `gSairMenu` (menu), `gNomeEd`/`gErrEd`/`gSairEd` (editar), `gCod`/`gErrEntrar` (entrar) e
  `gNomeCriar`/`gErrCriar` (criar); a Conta, `contaJaAnon`/`contaFormAnon` e `contaJaLog`/`contaFormLog` (o CSS
  `#contaForm:not(:empty)` virou `.conta-form`). O JS pega o que existe (`$("rkAntD") || $("rkAntS")`). No
  Brigadeiro saíram o `<g id="bandeja">` (dois, sem uso) e o `<defs>` com `id="bri"` repetido na demo (o degradê
  global já resolvia). Saíram também as regras `.resumo`/`.dia-nivel` do topo minimalista, que já era escondido
  por uma regra só. Sem mudança visual: painel idêntico pixel a pixel (4 abas × 2 temas) e Brigadeiro normal
  também; `varredura` sem IDs duplicados. Ao criar template condicional, id novo por galho (ou classe).

- **Revisão do minimalista** (13/12/2026; o dono aprovou os 4 blocos com prévia):
  - Vazamentos: demo do "Como jogar" do Eclipse sem o azul do normal (`.rules-demo .mini` em tinta e linhas finas); Sanduba com o ✕ dentro
    do `<h2>` das bandejas (`.modal h2 .close`), como os outros; Cordel com demo no curto (`.cd-demo`: CASA ligada em pontos + etiquetas);
    sem nuvem, Ranking e Conta têm "Tentar de novo" (`tentaNuvem`, reimporta nuvem.js).
  - Molde comum (fim de minimal.css): escala `--m-f1..f6` (11/13/15/19/24/32) e espaços `--m-s1..s4` (8/16/24/32); título do jogo 19 px em
    todos (sem `font-stretch`); `h2` das bandejas 20 px; texto do "Como jogar" 14 px. `.fim-row` vazia durante a partida (Brigadeiro, Ponto Cruz,
    Cordel, Novelo, Azulejo, Cofre) sem os 14 px: a última fileira fica a 832–836 px em 844 em todos. Cortado: `#tip` acima da barra de baixo.
    Brigadeiro: contador entre Desfazer e Recomeçar (`#cont` vai para `.tec`). Gerânio: embaralhar e olho sem fundo (ferramenta = só ícone).
  - `proto/sistema.html`: página de referência do modo (cores, traços, escala, espaços, botões, estados, linhas/áreas), claro e escuro,
    lendo os valores de minimal.css. Peça nova no sistema: pôr lá também.
  - Cofre: cilindro escolhido = traço vermelho de 3 px em cima e embaixo (não o contorno inteiro). Ajustes: notas longas com versão curta
    no modo (`.so-min` / `.sem-min` no index.html). Estatísticas: a lista do dia ficou como está (as duas colunas de 01/12).

## Varreduras (proto/)

Ferramentas de higiene do app (não vão para a página; são scripts de desenvolvimento):

- `node proto/varredura.mjs` — varredura estática: IDs duplicados, fonte < 11 px, `<img>` sem `alt`,
  `target=_blank` sem `rel`, botão só-ícone sem `aria-label`, dívida de especificidade (`!important`/`:not(#_)`),
  cores hex fora de variável, `style=` inline e títulos (h1/h2). Sai com código 1 se houver violação dura.
- `python3 proto/contraste.py` — contraste estático (resolve variáveis e calcula WCAG dos pares
  `color`×`background` declarados); lista pares < 1,6 e hex fora de variável. É aproximado (não acompanha
  fundo herdado, degradê, imagem nem `color-mix`): uma lista de suspeitos, não um veredito.
- `node proto/bump-v.mjs [--dry-run] [asset …]` — sobe o `?v=` dos assets comuns em todos os HTML e o
  `CACHE` do `sw.js` (passar `comum/tema.js`, por exemplo, para subir só aquele; sem argumento, sobe tudo).

## Versão da App Store (pasta `loja/`, desde 29/12/2026)

- Escolha do dono: na loja vão **só os 12 jogos da casa**; a web segue com os de fora. Começa pelo TestFlight.
- `node loja/monta.mjs` monta `dist-loja/` (fora do git) a partir dos mesmos arquivos, com trocas de texto que conferem se acharam o trecho:
  mexeu num trecho trocado, o script para com erro e a troca precisa ser refeita. Sem jogos de fora, sem adicionar pelo link, sem nomes de
  jogos de terceiros; o que a pessoa já tinha salvo deles fica guardado, só não aparece (nem o tempo deles no ranking).
- **Cobrança** (escolha do dono, 29/12/2026): desafio do dia dos 12 jogos grátis; uma **compra única** libera o arquivo de dias anteriores e os extras
  (estatísticas detalhadas, temas, ícones). Só Brasil no começo. A web será fechada pelo dono depois do lançamento: os links de compartilhar
  apontam para ela e o progresso de quem já joga só passa pelo backup.
- Na loja o Mondrian se chama **Moldura** (escolha do dono, 29/12/2026; na web segue Mondrian). Pasta e chaves salvas iguais.
- **App do iPhone** (`loja/app/`, Capacitor 9, 29/12/2026): pede Node 24+ e Xcode 27+. Uma vez: `cd loja/app && npm install`; a cada mudança: `npm run sync`
  (monta `dist-loja/` e copia para o projeto) e `npm run abrir`. Id `com.ahanauer.cachola`, só iPhone, em pé. O app não carrega nada da internet, fora os dados
  da nuvem: `monta.mjs` embute fontes e Firebase (e para se sobrar endereço do Google Fonts, gstatic ou da web), troca a vibração pela do sistema e tira o link da web
  dos textos de compartilhar. `CapacitorView.swift` tem o roteador que abre `pasta/index.html` (o padrão do Capacitor abriria sempre o painel).
  Preço: R$ 29,90, R$ 19,90 no lançamento. Idade: 18+ por enquanto.
- **Nome e ícone: Cachola** (30/12/2026, escolha do dono; só na loja, a web segue "Jogos do Dia"). O nome depende da consulta de marca, por isso mora só em
  `loja/nome.json` (com as formas "do …" e "ao …"): mudar lá e `npm run sync`; `monta.mjs` leva para as telas, `appName` e `Info.plist`, e para se sobrar o nome antigo.
  O id do app (`com.ahanauer.cachola`, escolha do dono) não muda depois do primeiro envio à Apple, mesmo se o nome mudar. Chaves salvas e código de backup não levam o nome. Ícones: desenhos em `loja/icones/*.svg`; no projeto, `AppIcon` (claro, escuro, tingido) e `AppIconMinimal`,
  que acompanha o Modo minimalista (`IconePlugin` em CapacitorView.swift, chamado pelo painel ao abrir; o iPhone mostra um aviso próprio a cada troca).
- **Teste no iPhone simulado** (29/12/2026, iPhone 18 Pro): `--sab-lock` do painel não trava em 0 e relê com ResizeObserver (`border-box`), porque no app a área
  segura chega depois da página; tela de abertura = `UILaunchScreen` com a cor `Fundo`. Ajustes aprovados com prévia: Gerânio normal, linha do começo vivo em 55 px (53 em tela baixa; em 59 encostava nos botões no iPhone) e
  sem "letras" com mais de 5 tamanhos; Ponto Cruz, botões em Noto Sans negrito (`font: … inherit` com tamanho é inválido); Cofre, "Um número de cada por raio".
  5PILA: "/N" do compartilhar e estatística seguem as tentativas do dia (10/8/6).
- **Excluir conta** (29/12/2026, Ajustes → Conta na nuvem, `gSheetExcluir` / `nuvem.excluirConta`; exigência da Apple até para conta anônima): apaga
  resultados nos grupos, passe, apelido, cópia do progresso e a conta; o progresso do aparelho fica. Com e-mail, pede a senha. Sair de um grupo
  (`deixaGrupo`) também apaga os meus resultados, passa o grupo para outra pessoa se eu era quem editava, e o grupo some se eu era a única.
  As regras novas (`firestore.rules`) estão no ar desde 29/12/2026. Por escolha do dono, a web não recebe isto agora: só a versão da loja. Testado nos emuladores do Firebase.
- **Proteção de apelidos e grupos** (30/12/2026; diretriz 1.2 da Apple: filtro, denúncia, bloqueio, contato), só na loja: `loja/moderacao.js` envolve o `window.nuvem`
  (`modera()`; vale também dentro dos jogos) e `loja/moderacao-telas.js` tem as bandejas (Denunciar e Bloquear no pé do perfil, escolha do dono); `monta.mjs` põe as chamadas. Filtro (`ofensivo`): palavra inteira ou trecho, com acento,
  número no lugar de letra e letra repetida; nome ofensivo que venha da web aparece como "Participante"/"Grupo". Bloquear: some só para quem bloqueou (`jogosDoDia.bloqueados`); se quem bloqueia
  criou o grupo, a pessoa sai e não volta (`banidos`). Denúncia: coleção `denuncias` (ninguém lê pelo app; ver no console do Firebase). `suspensos/{uid}`, criado à mão no
  console, impede de criar grupo, entrar e mudar nomes. Testado nos emuladores; regras no ar desde 30/12/2026, com o aval do dono.

- **Sem jogo livre no app** (02/01/2027, pedido do dono: era para a fase de testes): `monta.mjs` tira o toque longo no nome e na data, deixa a chave
  sempre desligada (`chave` em comum/proximo.js), corta o parágrafo "No Jogo livre…" do "Como jogar" e não leva os `livre.json`. A web continua com ele.

- **Vibração no app** (30/12/2026, pedido do dono: só ao toque, nunca ao tirar o dedo): `loja/vibracao.js` (posto em comum/tema.js pelo `monta.mjs`) vibra no
  `pointerdown` de botão, link, tecla e tabuleiro; `jogosHaptico()` só vale com o dedo na tela (casas e dentes do arrasto). Sem vibração de resultado depois de soltar
  (palavra certa, fim, doce na forminha). Onde a página rola, espera 60 ms e desiste se o dedo andou. Na web nada mudou.

- **Xcode Cloud** (30/12/2026): `loja/app/ios/App/ci_scripts/ci_post_clone.sh` instala o Node, as dependências e monta a loja antes de compilar; o esquema `App` é
  compartilhado (sem ele o Xcode Cloud não acha o app). O fluxo compila o ramo da loja, nunca `main` (lá não há `loja/`). O número de build é do Xcode Cloud, não do projeto:
  o próximo se ajusta no App Store Connect, acima do último já enviado. Dependência remota nova do Swift: pôr o `Package.resolved` no git.

- **Barra de abas do iOS** (30/12/2026, escolha do dono com prévia; só no app e **só no modo normal** — o minimalista segue com a barra plana da página):
  `AbasPlugin` (CapacitorView.swift) põe um `UITabBar` por cima do painel, com os mesmos ícones da barra da página (`monta.mjs` os tira de index.html para
  `Assets.xcassets/aba-*`). `loja/abas-nativas.js` manda aba, tema e novidade do Ranking, esconde a barra da página (segue no lugar, invisível) e recebe o toque
  (`abaNativa` → `irPara`). Some nos jogos e com bandeja aberta. O iOS não aceita cinza nas abas não escolhidas, e a barra não encolhe ao rolar.
  A barra da página já nasce escondida (classe `abas-nativas` no `<head>`); só volta se o app não responder. O tema escolhido em Ajustes vale para a janela do app
  (relógio inclusive), e a faixa do relógio usa a cor de fundo real de cada página (`loja/cor-fundo.js` mantém a `theme-color`).
  O efeito de borda do iOS 26 (faixa opaca + fio sob o relógio) fica desligado (`topEdgeEffect.isHidden`): a página vai até o alto da tela, sem faixa.

- **Entrar com Apple e Google** (30/12/2026, pedido do dono; só na loja): `LoginPlugin.swift` pede a conta ao iPhone, sem biblioteca de fora (Apple pelo iOS; Google
  pela janela de login do sistema, código + PKCE), e devolve a prova para `nuvem.entrarCom`; telas em `loja/login-telas.js` (Ajustes → Conta; "Já tenho conta" no Ranking).
  O ID do Google (app iOS no Firebase, `.apps.googleusercontent.com`) mora em `loja/login.json`; vazio = sem o botão do Google. O G é sempre colorido, sobre branco (regra da marca), também no minimalista.
  - **Nada se perde**: conta anônima é **ligada** (mesmo id: progresso e grupos iguais). Se aquele Apple/Google já tem conta, `trocaConta` entra nela e junta: dias e estatísticas
    somam (`juntaStats`; Sanduba e 5PILA conferidos com o histórico, `loginContadores`), nas preferências vale a conta (`entrou` em jogosDoDia.nuvem) e ela assume o lugar da anônima
    nos grupos (passe, `jogosDoDia.reentrar`). Entrar com e-mail faz o mesmo. Duas contas fixas não se juntam. Sair mantém o progresso no aparelho.
    A conta anônima antiga fica no banco, sem uso (não é apagada).
  - Quem espera a nuvem relê `ler()` antes de `gravar`: uma cópia velha já apagou um grupo recém-chegado.
  - Excluir conta com Apple/Google: a pessoa entra de novo para confirmar; com a Apple, o acesso é cancelado (`accounts:revokeToken`), o que pede no Firebase o Services ID, o Team ID e a chave da Apple.
  - Testado nos emuladores do Firebase com provas simuladas (firebase-tools 14, por causa do Java 21); o Swift só compila no Mac.

- **Contato e privacidade no app** (30/12/2026, para o teste externo; diretrizes 1.2 e 5.1.1 da Apple): `loja/sobre-telas.js` põe Ajustes → Sobre
  (e-mail público e política de privacidade numa bandeja). O e-mail mora em `loja/nome.json` (`contato`). Mudou o que o app guarda: atualizar a política ali e no
  documento público, com a data nova.
- **Teste externo no TestFlight**: o envio tem de ser "App Store Connect" (o "TestFlight Internal Only" nunca vai para gente de fora), e a primeira build de cada
  versão passa pela revisão da Apple. Cada envio pede número de build novo (`CURRENT_PROJECT_VERSION`).

## Publicar

1. Subir a versão do cache em `sw.js` (`const CACHE = "jogos-do-dia-vN"`).
2. Se mudar algo em `comum/`, subir o `?v=` dos scripts/estilos em todos os HTML.
3. Commit em português; `git push origin HEAD:main` (o GitHub Pages publica sozinho).

## Jeito de trabalhar

- Conversa em português.
- Mudança visual: mostrar prévia (390×844, claro e escuro) com opções e esperar a escolha.
- Desafios dos jogos de lógica: nunca exigir chute; os já publicados (até hoje) não mudam.

## Conteúdo dos jogos de palavras

- Público: gente com boa formação. Preferir conhecimentos gerais densos (história, artes, ciência,
  literatura, música, geografia, mitologia) a temas infantis; bichos, expressões e gramática só de vez em quando.
- 5PILA: desde 29/10/2026 a palavra do dia sai de `COMUNS` (só uso comum; nada de regionalismo, conjugação, feminino de
  adjetivo, estrangeirismo ou palavra pesada).
- 5PILA, letra repetida no palpite (13/12/2026, aprovado com prévia): a palavra secreta não repete letras, então só uma cópia conta
  (o jogo confere as certas primeiro; sem nenhuma no lugar, conta a mais à esquerda) e as outras entram como ausentes. Na marcação, a cópia
  que não conta é o valor 5 em `paint`, **desenhado em vermelho** (`paintClass` → `absent`; o dono não quis um sinal novo: assim a linha bate
  com a contagem). O 5 vale só para aquela ficha: não mata a letra (`letterIsRed` só olha o 1), não pinta a tecla, não apaga as outras cores.
  `propagateAll`: numa linha, se uma cópia está verde/amarela (à mão), as outras viram 5 sozinhas; sem marca à mão, só pinta o que é certo
  (verde conhecido: a cópia na coluna dele, senão a da esquerda; só amarelo: quando nenhuma cópia pode ser verde ali); na dúvida, deixa neutro.
  Toque (`paintTile`): numa cópia repetida de letra que já tem verde/amarelo, o passo do vermelho vira 5; pintar uma cópia de verde/amarelo
  tira a cor das outras da mesma linha (troca qual conta). Dica e revelação do fim usam `certoDe` (ausente de letra que existe = 5).
- Sanduba e 5PILA: o desafio do dia segue a semana pelas tentativas: seg–ter Fácil (20 / 10), qua–sex Normal (14 / 8),
  sáb–dom Difícil (10 / 6). Partida já começada guarda o seu `max`.
- Cordel: desde #20 (23/10/2026) é no estilo do Wend (LinkedIn): tabuleiro em pé, com forma sorteada (retângulo, cruz, losango,
  ampulheta, vaso, escada, ferradura, anel, halteres, zigue-zague, degraus; não repete de um dia para o outro; desde #21
  — o #20 é 6×6) e estrelas de cordel desenhadas à mão, cada uma diferente (casas bloqueadas); fora da forma não se desenha nada (só as letras mostram o contorno);
  a semana sobe de 27–31 letras (seg) a 45–50 (dom) (desde 24/10/2026; antes 19–23 a 42–48); as letras se dividem em palavras ligadas na horizontal, vertical ou diagonal (dois traços diagonais não se cruzam), todas
  usadas uma vez; palavra achada = bloco entalhado cheio, numa curva suave pelo rastro (sem contorno), borda de goiva, pontinhos de
  falha e lascas de goiva (pontudas nas duas pontas) na direção do traço; blocos e estrelas são pintados direto num canvas 2D,
  na hora e sem filtros SVG (filtros pesavam e piscavam no iPhone), com semente fixa por palavra; letras por cima em SVG vivo, em Caesar Dressing (`cordel/fontes`, OFL); embaixo, uma
  etiqueta com o tamanho de cada palavra (28/11/2026: só o número, "8"; achada = etiqueta cheia, sem a palavra; somem quando o jogo termina). Palavras de resposta em `cordel/respostas.json` (comuns: substantivos e
  adjetivos no masculino singular e verbos no infinitivo; sem nomes próprios, plurais, conjugações). `cordel/gerador.mjs`
  confere com `alternativas.json` (lista larga, com plurais e conjugações) que a divisão é única e sai sem chute (sempre
  há uma casa que só cabe numa palavra). Dica comum (uma por dia): começo e fim da próxima palavra. O formato de temas
  ficou em `gerador-temas.mjs`/`temas-novos.mjs` (até o #19).
- `comum/acervo.mjs`: temas do Cordel (campo `c`; os campos da Panelinha, que saiu, ficaram). Área (`a`) para o rodízio;
  família (`f`) para não pôr dois temas parecidos no mesmo dia.
- Ponto Cruz (pasta `cruzadinha`): desde 16/10/2026 é um **sudoku 6×6 de dados** (blocos 2×3), faces do dado em
  ponto-cruz, uma cor de linha por dado, do frio ao quente (`--d1`…`--d6`: roxo, azul, turquesa, verde, laranja, vermelho); o erro não usa cor: tecido riscado e moldura tracejada na linha escura; as reveladas
  ganham um quadradinho de tecido tingido e ponto mais grosso; anotações em mini dados.
  `cruzadinha/gerador.mjs`: solução única e só lógica, com um resolvedor "de gente". Pouca anotação: de segunda a
  sexta quase tudo sai olhando (a dificuldade vem de menos casas e de casas mais escondidas, com poucas à vista por vez);
  sábado pede um lance à frente ("apontar"), domingo dois (no máximo). Nada mais longo que isso, e sem memória:
  o resolvedor refaz as possibilidades a cada casa (o lance vale só para achar a próxima casa, como quem não anota).
  As palavras cruzadas antigas foram descartadas.

## Cofre (pasta `cofre/` desde 27/11/2026, `engrenagem/` só redireciona; id e chaves "engrenagem"; jogo de lógica com números, desde 27/11/2026; chamou-se Engrenagem no 1º dia)

- **Dois desenhos** (10/12/2026, pedido do dono): **normal = mostrador circular** (o de 27/11, restaurado) — eixo central
  fixo (`rot[0] = 0`), discos 1..A-1 giram e a **régua** embaixo do tabuleiro voltou; cada raio fechado acende a marca e a
  cunha verde. **Minimal = cilindros verticais** — cada coluna é um disco, cada linha é um raio; **todos giram, inclusive o
  1º** (a solução de referência é tudo em 0); arrastar o cilindro para cima/baixo gira, e um toque na metade de cima/baixo
  gira um passo; a coluna de status à direita marca as linhas fechadas. No minimal não há régua nem cadeados. A lógica
  (`raiosOk`, dica, histórico, progresso) não mudou.
- **Travas no normal** (10/12/2026, pedido do dono): cada disco que gira (1..A-1) tem um cadeado de 44 px embaixo do
  tabuleiro; travado, o disco ignora arrasto, toque e régua e ganha hachura no anel. O estado fica no save (`travado`);
  a dica destrava o disco do alvo antes de girar. O eixo não se trava.
- **Cores no minimal** (10/12/2026): seleção = contorno vermelho (agora); linhas fechadas = verde `--m-ok`; erro = forma
  em tinta. O contorno do cilindro escolhido continua (o 1º já abre selecionado); saíram a linha central do bloco
  selecionado, as faixas de risco de cada cilindro (a coluna é a régua), os marcadores das linhas ainda abertas (só as
  fechadas aparecem) e a borda externa do tabuleiro. O pontilhado é o fundo de cada coluna, com vãos sólidos de 4 px.
  **Normal** = painel do contador do 5PILA (janela escura, aro de metal, números em Courier, LEDs verdes); **minimal** =
  números em Doto; sem linhas horizontais. Sem gancho. O "Como jogar" e as duas demonstrações mudam com o modo (circular
  no normal, cilindros no minimal; discos/raios x cilindros/linhas). No minimal, no iPhone, o label transparente de
  vibração do `#tab` cobre o tabuleiro (o alvo do toque é o label, não o cilindro); por isso a coluna é achada por
  `document.elementsFromPoint` (o `closest(".drum")` no alvo não serve). Os detalhes do desenho circular abaixo valem
  para o normal; no minimal valem os cilindros.

- **Números** (27/11/2026 à tarde, escolha do dono "para manter a estética" do cofre; de manhã foram contas, depois símbolos de
  cor + forma): discos concêntricos e um número gravado por fatia, de 1 a N (N = nº de discos; o valor guardado 0 aparece como 1):
  cinza escuro com fio de luz embaixo no metal, branco no eixo preto. Resolvido = **em cada raio, um número de cada** (sudoku em
  roda; com 4 discos, 1, 2, 3 e 4 em todo raio). Os desafios são os mesmos (só muda o desenho). O disco preto do centro é o
  **eixo, fixo**; os outros giram. Interação (01/12/2026, pedido do dono: "melhor de jogar", não mais fácil): arrastar gira **em dentes**
  (o disco anda fatia por fatia sob o dedo, números sempre nos raios, vibração em cada dente; o ângulo é somado a cada movimento — antes passar
  de meia volta dava tranco); toque x arrasto por 10 px de dedo; toque = um passo, **horário na metade direita do cofre, anti-horário na esquerda**;
  o disco tocado fica **escolhido** (`sel`, contorno; no minimal, o cilindro em vermelho) e, no normal, a **régua** embaixo do tabuleiro (`#regua`, 26 px por fatia,
  riscos que seguem o dedo, agulha no meio; toque nas metades = ±1) gira ele sem o dedo cobrir os números. Sem setas (o dono recusou).
  Movimento (01/12/2026, o dono achou confuso ver os números trocarem de lugar sem girar): pela régua o disco gira contínuo junto com os riscos e
  encaixa no dente mais perto ao soltar; no arrasto direto, cada dente é alcançado com um giro curto (`drag.alvo`, ~100 ms), não um salto.
- **Visual = mostrador de segredo de cofre** (o dono mandou a foto de um, 27/11/2026; antes houve "esmalte liso" e "metal
  polido"): aro cromado, trilho preto, discos de alumínio escovado com a graduação gravada (5 risquinhos por fatia, giram com o
  disco) e brilho fixo de cima; no centro, a manopla serrilhada com tampa preta. Cada raio tem uma marca branca no trilho
  (como o "zero"), que fica verde e brilha quando o raio destrava, com uma cunha verde clara. O mostrador é igual no claro e no
  escuro; a página é cinza-aço. Fim: "Cofre aberto!"; celebração `ARTE.engrenagem` = o mostrador gira e para no zero, a marca
  acende. Cartão do painel aço (#d9dde2 / escuro #25292e), emoji 🔐.
- **Área de toque** (27/11/2026, o dono pediu contra toque no disco errado): discos largos (manopla R0 = 30, discos até
  R1 = 171, aro RB = 198 no viewBox de 400); `anelEm` pega o disco pela faixa, sem sobreposição; manopla e eixo não respondem,
  salvo a beirada de fora do eixo (vale como o 1º disco); trilho e aro valem como o disco de fora. O disco sob o dedo acende
  (contorno branco) já no toque, antes de girar.
- **Estratégia = cadeia** (27/11/2026): `cadeia(P)` em motor.mjs — com o eixo travado, sempre há um disco que só cabe numa
  posição sem repetir símbolo com os já travados; trava e repete. O gerador só aceita desafios com cadeia e solução única; a
  dica gira o próximo disco da cadeia e diz por quê; o "Como jogar" ensina o método ("Como pensar").
- `cofre/gerador.mjs` (EPOCH 27/11/2026; `NIVEL` = [discos, raios, porta única]). Desde o #6 (02/12/2026; pedido do dono: nível 1 fácil demais, o antigo 3 virou o 1):
  seg 4 × 6, ter 4 × 8, qua 4 × 10, qui 5 × 8, sex 5 × 10, sáb 5 × 10 e dom 5 × 12, os dois com "porta única" (no começo só um disco se acha
  olhando o eixo; `portasIniciais`). Antes: 3×6, 3×8, 4×6, 4×8, 4×10, 5×8, 5×10 (os #1–#5 ficam). Com 12 raios os números do eixo ficam
  mais perto da borda dele (`r1 - 11`/`r1 - 12`) para caberem maiores. Seis discos ficou de fora: anéis finos demais para o toque.
  Números do centro (01/12/2026, pedido do dono): no minimalista o eixo cresce conforme os raios (`eixoR(A, n)`: o tamanho que deixa os números
  dele iguais aos dos outros discos, com disco que gira de no mínimo 28 de largura; 5 × 12: eixo 70 em vez de 56) — `faixa` e `anelEm` usam o
  mesmo valor. Números do cofre no minimalista em IBM Plex Mono negrito (`FONTE_MIN`, em teste: a Doto em pontos perde forma pequena).
  Marcas dos raios no centro (01/12/2026, ideia do dono): no minimalista os risquinhos saem da borda e viram uma rosa no miolo do eixo (de
  0,25 a 0,37 do raio do eixo, na cor do fundo; raio destravado = ponto vermelho a 0,31); com a borda livre os discos vão até R1 = 196
  (era 182) — no 5 × 12 os números passam de 14,4 para 17,5.
  cada raio da solução é uma permutação sorteada, todo disco usa todos os símbolos. `desafios.json` (400 dias,
  `v: 2`, na rotação da solução) e `livre.json`. Partida salva de outro desafio no mesmo dia é descartada, com o tempo nas
  estatísticas (`loadDaily`).

## Almanaque (pasta `almanaque/`, id `almanaque`, desde 14/12/2026; em teste)

- Adivinhar o **ano exato** de acontecimentos (1500–2020). Começa com 1 pista; cada chute errado diz só **antes/depois**
  (o dono recusou faixas de temperatura e zoom: "entrega demais") e abre a próxima pista, da mais difícil para a mais fácil.
  Um chute por pista (15/12/2026, pedido do dono: antes sobrava 1 chute depois da última pista): a última pista abre o último chute. As pistas vão da mais difícil para a mais óbvia — a última é sempre a mais conhecida do ano (último item do banco), para só um expert acertar de primeira. Pistas por nível (seg → dom): 6, 6, 6, 5, 5, 4, 4.
- Entrada = **só a fita** (linha do tempo sob agulha fixa, 10 px por ano, arrasto com inércia; toque de cada lado da agulha = ±1 ano).
  Sem teclado, sem rodas e sem o mapa de visão geral (o dono achou as duas fitas redundantes). Pista nova em destaque (`#destaque`), antigas em lista curta.
- Tema: almanaque de farmácia (papel creme, preto e vermelho; Playfair Display, Libre Caslon Text). Minimalista: destaque e fita em área de pontos (os anos descartados perdem os pontos; tracinhos e anos apagados nos dois modos),
  agulha vermelha (agora), verde quando acerta. No minimalista a linha acima da fita (último chute · antes/depois · intervalo) fica escondida — a fita já mostra; só aparece o aviso "já foi" (`.f-topo.aviso`), sem mexer no layout.
- **Banco de pistas** (refeito em 14/12/2026, pedido do dono: popularidade e importância primeiro, com curiosidades e eventos populares):
  edita-se em `banco/*.txt` (uma linha por pista: `Categoria | texto | chave | artigo na pt.wikipedia`; `# ANO` abre o ano; da mais difícil
  para a mais conhecida — **a última é a mais óbvia do ano**, escolhida a dedo) e `python3 almanaque/banco.py` gera `pistas.json`
  (`[cat, texto, chave, artigo]`), conferindo formato, categoria, texto repetido, ano escrito no texto e o mínimo de pistas (4 antes de 1800,
  5 até 1879, 6 depois). Categorias: Brasil, Mundo, Ciência, Cultura, Música, Esporte, Curiosidade. 136 anos, ~1.020 pistas (antes 78 e 578);
  em 20/12/2026, 234 anos e 2.120 pistas (todos os anos de 1880 a 2020, mais anos antigos para o fim de semana; anos de 1950 em diante com 12+ pistas).
  `fama.py` mede cada artigo (visitas na pt em 60 dias + em quantas Wikipédias existe; cache em `.cache-wiki/`, a API limita muito: roda devagar
  e não grava zero quando recusa). A fama mede o assunto, não o quanto a pista entrega o ano (Hitler é famosíssimo, "nasce Hitler" não é a
  pista mais fácil de 1889): serve para achar pista obscura tarde demais na fila; a ordem final é julgamento. Conferência: `confere.py` (a chave
  na página do ano, en/pt) e `confere2.py` (o ano no resumo do artigo do 4º campo); as que as páginas de ano não citam (filmes, discos, fatos do
  Brasil) foram revistas à mão.
- **Ano pode voltar** (20/12/2026, escolha do dono): com seg–qui gastando ~208 anos por ano e só 141 entre 1880 e 2020, nunca repetir
  é impossível. O gerador usa anos novos primeiro e, quando a faixa do dia acaba, deixa voltar um ano que saiu há `VOLTA` dias ou mais
  (210, ~7 meses; com 240 o calendário trava em julho de 2027 por falta de anos “descansados”), só com pistas que ainda não saíram nele —
  a última da volta é a mais conhecida das que sobraram. Cada nível prefere os anos que os mais fáceis não podem usar (guarda os recentes
  para segunda e terça). Quando o banco acaba, o gerador grava até ali e avisa (`AVISO: o banco acaba no #N`). Conta de manutenção:
  cada dia gasta ~5 pistas; para estender, pôr pistas novas (de preferência nos anos de 1880–2020 e nos antigos) e rodar o gerador.
  Os dias novos não guardam mais `extras` (a página usa o pistas.json). `PUBLICADOS` = 7 em 20/12/2026.
- `gerador.mjs` → `desafios.json` (#1 = 14/12/2026; até o #261, 01/09/2027, em 20/12/2026): seg–qui só anos recentes (desde 1950/1930/1900/1880), sexta desde 1800, sábado e domingo
  podem ser antes de 1800 (só anos do banco); ano não volta antes de 60 dias, nem a mesma década dois dias seguidos. `PUBLICADOS` = dias que já
  foram ao ar e não mudam (1: o #1). `escolhe()` (igual na página, para o jogo livre): a última pista é sempre a última do ano; as outras saem de
  posições-alvo pelo nível (1–3 as mais fáceis, 4–5 espalhadas a partir da 2ª, 6–7 a partir da 1ª), **no máximo 2 da mesma categoria** (a mais
  perto do alvo que não estoura) e, se der, sem duas seguidas da mesma categoria.
- **Nota** (14/12/2026, ideia do dono; menor = melhor): acertou = nº de chutes (de primeira = 1); não acertou = chutes (N) + distância
  do último chute ao ano — qualquer derrota fica atrás de qualquer vitória. Pílula do painel, faixa de fim e ranking mostram só o número
  ("✓ 3", "✗ 47"; `max: 0` = sem "/max" em `fmtR`/`rkFmt`).
- Salva `almanaque:dia:N` (`chutes`, `done`, `won`, `nota`, `dica`, `faixa`; `tries` = chutes durante a partida e a nota depois, `max` = N);
  `almanaque:stats` = `{ tries: {N: nota}, won: {N: bool} }`. Ranking como o Sanduba (`tipo: "tries"`, quem não acertou vai para o fim).
  Jogo livre (toque longo no nome): ano sorteado do banco, pistas escolhidas como no gerador.
- **Padrões do app** (14/12/2026, revisão pedida pelo dono): cabeçalho, bandejas, botão e textos de apoio em Noto Sans como os outros jogos;
  a letra de jornal (Libre Caslon, Playfair) só no conteúdo — pistas, o ano grande e a fita (Playfair só no ano selecionado; anos da régua e dos chutes em Noto Sans, sem encavalar). Cabeçalho voltar · nome · 💡 · ?. **Dica**
  (`ghDica`, opção "B"): estreita a fita para ~30 anos que contêm o ano (posição fixa por desafio), não muda a nota, marca 💡.
  **Trilha** (14/12/2026, opção "B"): as pistas que passaram ficam numa linha vertical, cada uma com o chute que veio dela embaixo ("1940 ▸"), e o ponto da trilha alinhado com o ano (verde no acerto); a de agora em destaque, só com a categoria (sem número nem "pista X de Y"); as que faltam = marcadores vazios no fim da trilha, sem texto. "Último chute" no destaque só no normal (no minimalista os marcadores já dizem). No fim, todas viram trilha. A lista rola por dentro e `mostraDestaque()` põe a pista de agora inteira à vista (scrollTop calculado; o scrollIntoView não rolava no iPhone e a pista nova ficava escondida).
  Instrução `#tip` embaixo do botão Carimbar (some com `jogoVeterano`). Bandeja de fim: ano em Noto (Doto no minimalista), "Suas pistas" e
  "Você sabia? Também em ANO" (opção "C", 14/12/2026: fileira com os chutes — "1940 ▸ · 1975 ◂ · 1964 ✓", acerto em verde, duas fileiras iguais com mais de 4 —, as pistas com número e categoria num bloco com divisórias, e o resto do ano agrupado por categoria). Celebração `ARTE.almanaque` = carimbo vermelho "ACERTOU" batendo. Ícone sem texto: bloco de almanaque com
  argolas, cabeçalho vermelho, fita do tempo com a agulha e a marca de um carimbo.
- **Fim e exploração** (17/12/2026, opção "A" com o banco inteiro): no fim, as pistas que faltaram e o resto do ano aparecem **na tela do
  jogo**, embaixo da trilha ("Também em ANO", do mais conhecido para o mais difícil, `desenhaFimLista`); a bandeja de fim ficou só com os
  dados da partida (ano, nota, chutes, semana, grupo, doca). Depois do fim a **fita fica livre**, ano a ano: o ano sob a agulha mostra
  os fatos dele do `pistas.json` inteiro (136 anos; o dono aceitou que isso revela pistas de desafios futuros), o ano do desafio fica
  marcado em verde na fita, em cima "voltar a ANO" + "N fatos"; ano sem fatos = aviso com os vizinhos (`vizinho`). Os chutes saem da
  fita enquanto explora. No minimalista a agulha volta a vermelho explorando (agora) e a linha de cima aparece só explorando; o "arraste
  para ver outros anos" só no normal, até a 1ª vez (`almanaque:explorou`). Separação no minimalista (opção "B"): linha cheia de 1 px em
  `--m-fraco` em cima da fita e a lista esmaece embaixo (80 px depois do fim, 14 px durante a partida; a lista rola na vertical, a fita na horizontal).

## Sanduba (pasta `sanduba/`, id `sanduba`; chamou-se Misto e depois Sando, voltou a ser Sanduba em 15/12/2026, pedido do dono)

- `sando/` e `misto/` só redirecionam para `sanduba/`. As chaves salvas (`sanduba-daily-…`) e o id nunca mudaram.
- `data-jogo="sanduba"` (pasta) nos seletores do minimal.css e nas chaves de `GLIFOS`/`PX` em tema.js. As classes internas da
  celebração (`.sando-cam` etc. em comum/celebra.js) ficaram com o nome antigo (não aparecem para ninguém).

## Mondrian (pasta `mondrian/`, id e chaves `retalhos`; chamou-se Retalhos e depois Azulejo, até 24/12/2026)

- `azulejo/` e `retalhos/` só redirecionam. As regras, os desafios e as chaves salvas (`retalhos:`) não mudaram. O que este arquivo diz
  de "Azulejo" em datas anteriores vale para o Mondrian, salvo o desenho dos painéis (abaixo).
- **Normal** (opção "A", escolha do dono): linhas pretas, cada reta com a sua espessura de ponta a ponta (10, 15 ou 21, `espessura`), sem
  contornar a tela; casa vazia = tela crua. **No escuro a tela é preta e as linhas, claras** (pedido do dono).
- **Cores** (`compoe()`, "conforme os padrões do artista"): o branco domina; cada primária no máximo uma vez (às vezes falta uma), longe
  uma da outra e perto da borda; um ou dois cinzas. Sai só das etiquetas (casa e número), nunca da solução: a cor não é pista. O campo `c`
  dos desafios não é mais usado.
- **Minimalista** (opção "M3"): as mesmas cores, linhas de uma espessura só, contornando também a tela. Exceção escolhida pelo dono à regra
  mono: aqui vermelho, azul e amarelo são tinta do quadro. Prévia certa e selo seguem em verde.
- Etiqueta pendente = cheia; no painel certo = contorno, menor, na mesma casa; **quadro pronto = sem etiquetas**.
- No normal, certo e errado sem cor: prévia contínua = bate, tracejada = não bate; painel errado = listras e contorno tracejado.
- Celebração `ARTE.retalhos`: as linhas correm e os planos se enchem; usa as variáveis de cor da página do jogo.

## Brigadeiro (no lugar da Panelinha desde 17/10/2026)

- Inclinar a assadeira (7 × 8): cada seta faz TODOS os brigadeiros rolarem juntos até bater (chocolate, borda, outro doce,
  forminha cheia). O doce cai na forminha da cor do seu granulado ao passar por ela; forminha de outra cor não segura.
  (Começou como "empurrar caixas" com colher de pau; trocado no mesmo dia, ano todo refeito.)
- Visual: assadeira de alumínio, papel-manteiga, paredes de barra de chocolate, forminhas rosa/azul/amarelo/verde;
  ícone e fim = um brigadeiro caindo na forminha rosa. Desde 27/12/2026 (pedido do dono) **sem botões de seta também no
  normal**: só o gesto de deslizar no tabuleiro, como no minimalista (no computador, as setas do teclado). Embaixo, uma linha só:
  Desfazer · forminhas e contagem · Recomeçar.
- `brigadeiro/motor.mjs` (inclinar + busca em largura do mínimo de inclinações) serve o gerador e a dica da página.
- `brigadeiro/gerador.mjs`: sorteia paredes, forminhas e doces e resolve. Desde 22/10/2026 a semana vai de 3 doces e 4–6
  inclinações mínimas na segunda (o antigo nível 3) a 4 doces e 10–13 no domingo; sábado e domingo como antes.
  A dica faz a próxima inclinação ótima; se travou, volta até ter saída.

## Gerânio (jogo de palavras no estilo Spelling Bee, desde 04/11/2026; chamou-se Girassol até 05/11/2026)

- **Versão 7 (desde o #22 = 25/11/2026, `v: 3` no desafio):** de novo **7 letras** (6 pétalas + miolo), com as mesmas palavras do
  dia de uso corrente da 6.2 (verbetes.json) e o mesmo dicionário largo para as raras (+50%). O dono achava fácil: listas de
  **~50 (seg) a ~80 (dom)** palavras do dia (`NIVEL`: 46–54, 50–58, 54–63, 58–67, 62–72, 66–77, 72–85) e a dificuldade da semana
  vem do **vocabulário**: `geranio/uso.json` (gravado por `verbetes.py`, a mesma nota de uso na escala do icf) dá a frequência de cada palavra;
  cada flor tem a média de uso das suas palavras e cada nível pega uma fatia (segunda = flores de palavras mais usadas, domingo =
  menos usadas; `VOCAB` no gerador). **Meta**: Gerânio = metade dos pontos possíveis (`P.v === 3` na página). Os #1–#21 ficam como saíram.
  (De 24 a 26/11/2026 houve as "formas comuns", formas.json, com plurais e conjugações nas palavras do dia; o dono pediu para tirar.)
  **Vocábulos de dicionário** (27/11/2026, valem a partir do #25; os publicados mantêm as letras e refazem a lista): palavras do dia = só
  vocábulo — lema do **DELAS PB** (dicionário de lemas do pt-BR do NILC/USP, no Unitex: github.com/UnitexGramLab/unitex-lingua,
  `pt-BR/Dela/DELAS_PB_2018.dic`; sem +Pr e sem contrações), infinitivo, ou `vocabulos-manter.txt` (revista à mão: substantivos que o
  DELAS só tem como flexão — lógica, editora, chamada, calcinha — e palavras correntes que ele não tem — sozinho, riacho, clicar, meme).
  Nada de plural, feminino, diminutivo, particípio puro (comprado; cansado fica: mais usado que o verbo ou substantivo no DELAS) nem
  conjugação (forma de verbo só se o DELAS também a tem como substantivo/adjetivo: busca, volta, olho, começo; `vocabulos-fora.txt` tira
  as em que o uso é o do verbo: passa, empurra, tento). **Uso corrente** = nota ≥ 2,6 (zipf; `CORTE`), mediana de legendas pt-BR
  (OpenSubtitles), wordfreq (large_pt), icf do fserb e brWaC (corpus da web brasileira, só as 10 mil mais frequentes), na grafia exata
  (ariá não herda "ária"). Nenhuma fonte é só Brasil contemporâneo (legendas e wordfreq misturam Portugal; o corpus Carolina não estava
  acessível): palavras e grafias de Portugal, nomes e estrangeirismos que passam vão para `nomes-proprios.txt`. ~9,7 mil palavras;
  faixas de ~55 (seg) a ~85 (dom) (`NIVEL`: 50–60, 54–64, 58–68, 62–73, 66–78, 70–83, 75–90). Limite conhecido: palavras de cozinha e
  da roça aparecem pouco nos textos (untar, aipim, torresmo ficam abaixo do corte, como raras).
  **Uso corrente revisto (27/11/2026, à noite; o dono via palavras de igreja, de repartição e de jornal como comuns e palavras do dia a
  dia como raras):** nota = ½ fala (legendas) + ½ mediana das fontes escritas (wordfreq, icf, brWaC), corte 2,5. `vocabulos-populares.txt`
  = palavras brasileiras de comida/cultura que as legendas (traduzidas) não têm (paçoca, chimarrão, capivara); `vocabulos-religiosos.txt`
  = vocabulário de igreja/Bíblia pouco usado fora dela (vale como rara; igreja, padre, missa, rezar seguem do dia). Sobrenomes e municípios
  que também são palavra comum voltam (guerra, leite, jardim, barata, raposa, pedreira): `nomes-proprios.txt` e a lista de municípios só
  tiram o que não é palavra comum do DELAS ou não se fala; `PORTUGAL` em verbetes.py veta de vez (Portugal, estrangeirismos, nomes,
  "português de legenda" como meritíssimo). Sem acesso à rede nesse dia: não houve fonte de livros nova (fica a ideia de somar um corpus
  de livros/literatura popular do Brasil quando der).
  **Revisão à mão de 30/11/2026** (o dono não conhecia "adido", palavra do dia do #27, e via palavras bem mais comuns como raras): os textos
  da internet puxam para notícia, repartição, ciência e Portugal e quase não trazem casa, cozinha e roça. `vocabulos-raros.txt` (~560:
  adido, medial, cessão, outrem, gentílicos distantes, termos técnicos, grafias de Portugal) vale como rara, junto das religiosas; em
  `vocabulos-populares.txt` entraram ~140 do dia a dia (dedal, moela, coco, burro, jiló, talher, peneirar, refogar, e particípios usados como
  adjetivo: chateado, lotado, gripado, mimado). Como as fontes não estavam acessíveis, verbetes.json e uso.json foram corrigidos direto
  (uso 11,5 para as que entraram) e verbetes.py lê as duas listas na próxima vez. "geada" faltava no dicionário (palavras.txt) e entrou.
  Revisão feita com as palavras do dia de uso acima de ~11,8 que não estão em nenhuma lista de palavras comuns (base.json, respostas do
  Cordel, COMUNS do 5PILA) e com uma lista de coisas do dia a dia pensada à mão; vale repetir quando aparecer outra.
  **Corte mais baixo (30/11/2026, o dono aceitou mais palavras do dia se o uso for alto):** a faixa logo abaixo do corte (nota 2,3–2,5,
  medida pelo navegador do app no Mac com as legendas e o icf do fserb — o wordfreq e o brWaC não carregam por lá) é quase toda
  conjugação, nome, termo técnico ou estrangeirismo; ~250 correntes entraram à mão em `vocabulos-populares.txt` (uso 12,8): corriqueiro,
  saleiro, minissaia, esparadrapo, câimbra, losango, gerânio, desfiado… O `CORTE` de verbetes.py continua 2,5.
  Ordem: verbetes.py (8 argumentos: ver o cabeçalho) → grafia.py → gerador.mjs.
- **Versão 6.2 (do #3 ao #21, 06 a 24/11/2026):** flor de **5 pétalas** (6 letras); palavras do dia = só **verbetes** de
  dicionário de uso corrente (`geranio/verbetes.json`, feito por `geranio/verbetes.py`: verbete minúsculo do VERO, verbo no
  infinitivo, sem plural/feminino flexionado/conjugação; grafia exata com icf ≤ 14 ou no Cordel; sem estrangeirismos,
  `nomes-proprios.txt` e lugares). Desde 07/11/2026 entram também as palavras do `lexico` do fserb com icf ≤ 14 (o VERO não
  traz como verbete muitas palavras de base que gera por regra: corda, faca, carne, dedo, roda, casa), sem plurais e sem
  conjugação pura (gerúndio, ou forma bem menos usada que o próprio verbo: fico, toma, anda saem; cedo, entre, casa, nada ficam);
  Desde 08/11/2026: do léxico só entra o que o VERO conhece com a mesma grafia (tira paper e outros estrangeirismos), e
  municípios só ficam fora se pouco usados como palavra (icf > 11,3: pedra, escada, recife voltam; piracicaba não); a
  conjugação sai se não for ao menos meio ponto de icf mais usada que o verbo (busca, venda, volta, troca entram);
  estrangeirismos e nomes achados cruzando com o hunspell de inglês em `nomes-proprios.txt`.
  Uso corrente (08/11/2026): icf ≤ 12, ou icf ≤ 14 e ≥ 30 ocorrências nas legendas pt-BR do OpenSubtitles
  (github.com/hermitdave/FrequencyWords, `pt_br_full.txt`, 5º argumento de verbetes.py); a faixa incerta (icf 12–14, até 6
  letras diferentes, ~3,9 mil) foi revista à mão: nomes, grafias de Portugal, termos técnicos, prefixos e conjugações que
  passavam ficam em `nomes-proprios.txt` (parra, deca, gajo, autocarro). ~9,8 mil palavras.
  Os dias já publicados guardam as letras e a lista é refeita (`refaz` no gerador).
  Todo o resto do vocabulário continua valendo como rara (+50%). Listas: seg 10–14 … dom 33–50.
  Pangrama: + 1 ponto por letra da flor. A página desenha quantas pétalas o desafio tiver (os #1 e #2 têm 6).
  **Meta** (05/11/2026, escolha "pontos de N palavras"): Gerânio = pontos de N palavras do dia médias (pontos possíveis ÷
  tamanho da lista), N pelo nível: 10, 11, 13, 15, 17, 19, 22 (seg → dom), no máximo os pontos possíveis; os outros níveis são
  frações da meta (as mesmas de antes). Rara vale +50% (arredondado para cima). Os #1 e #2 seguem 35% e raras em dobro.
  **Grafia** (`geranio/grafia.py`, 05/11/2026): a jogada é a sequência de letras sem acento (vale e conta uma vez). Para mostrar:
  a grafia mais usada (icf exato: vídeo, século, colônia — não a versão sem acento da internet); palavra do dia = a grafia do
  verbete (verbetes.py: icf exato ≤ 14 ou como o Cordel escreve: jogo, não jogó; sem grafias pré-Acordo como pára); se outra
  grafia da mesma chave é outra palavra corrente (icf ≤ 12,3, no `lexico` do fserb, não verbo nem nome próprio), as duas com
  " · ", a mais usada antes (país · pais, março · marco, metro · metrô). `palavras.txt` guarda a grafia (as raras aparecem
  acentuadas); duas grafias = duas linhas seguidas. Ordem: verbetes.py → grafia.py → gerador.mjs.
  **Versão 6.1** (7 letras, palavras do dia = comuns + flexões, base.json/comuns.mjs) guardada no ramo `geranio-6.1`.

- **Traço cinza solto à esquerda da palavra** (22/12/2026, achado do dono no iPhone, às vezes, depois de alguns palpites; não reproduz no
  Chromium): a `.palavra` encolhia com o conteúdo (aviso largo → palavra curta) e o iPhone deixava a sobra sem repintar. Agora ela ocupa a
  largura toda (`align-self: stretch`) e pinta só dentro de si (`contain: paint`); a linha da palavra ficou idêntica pixel a pixel nos dois
  modos e temas (palavra, aviso de erro e de acerto). Se voltar a aparecer, o próximo passo é pôr a `.palavra` numa camada própria.
- Pasta `geranio/` desde 05/11/2026 (`girassol/` só redireciona). O id (`girassol`) e as chaves salvas (`girassol:`) ficaram
  com o nome antigo, para não perder progresso.
  Cores (opção "A"): pétalas vermelhas (#e2433f / escuro #d93a37) com letras brancas, miolo amarelo (#f6d77a) com letra
  vinho; no painel, cartão rosado (#f7cdc6 / escuro #3c2220). Último nível da régua e "pleno" = "Gerânio". Celebração e
  ícone (opção "A"): duas folhas de gerânio (recortadas, com o anel escuro) e a flor com as pétalas do jogo em degradê, nervuras,
  brilho na borda e estames no miolo; sombra embaixo, no estilo dos outros ícones (comum/celebra.js, ARTE.girassol).

- 7 letras numa flor simples: 6 pétalas em gomo (escolha "mais redonda", 05/11/2026) em volta do miolo liso com um
  pontilhado (a letra obrigatória). Pétala: laterais paralelas (fresta de largura constante), borda de dentro no arco do miolo,
  ponta de fora numa curva contínua tangente às laterais; cantos de dentro arredondados de leve pelo traço. As pétalas são
  calculadas já giradas (sem `transform`). Régua = barra fina contínua; barra das achadas só em texto.
  Palavras de 4+ letras, letras podem repetir; acentos e ç não contam. Pontos: 4 letras = 1, mais longa = 1 por
  letra, pangrama (as 7 letras) +7. Sem cronômetro: o resultado são os pontos.
- **Vale toda palavra que existe** (não se julga se é comum — isso só muda os pontos): dicionário `geranio/palavras.txt` =
  hunspell pt-BR do LibreOffice (VERO) expandido em todas as flexões por `geranio/dicionario.py` (só palavras com até 7 letras
  diferentes; todas as flexões e conjugações), **sem estrangeirismos** (regra `ESTR`: k/w/y, consoantes dobradas, sh/th/ph/ck,
  "s"+consoante no começo, final em consoante estranha; mais a lista `ESTRANG`, achada cruzando com o hunspell de inglês) e
  **sem nomes próprios** (maiúsculas fora; os que o VERO traz em minúsculas — países, nomes de gente — na lista `NOMES`),
  menos as bloqueadas (`geranio/bloqueadas.txt` → `bloq` em desafios.json; desde 28/11/2026 só ofensas a grupos e gíria sexual
  explícita, ~50 — a lista 'negativas' do fserb barrava palavras comuns como coco/cocô, burro, pinto, transar, gozar, rola, picadas). Tudo isso sai já no verbete, com plurais e flexões. As **palavras do dia** (comuns + flexões: `geranio/base.json`, feito por
  `geranio/comuns.mjs` — respostas do Cordel, palavras frequentes do fserb/pt-br sem nomes/estrangeirismos (`STOP`), qualquer forma
  do VERO com icf ≤ 12,5 (teia, dita, tina), verbetes minúsculos do VERO até icf 13,5 (a frequência da internet subestima substantivos: anta, nata, tear), conjugações frequentes e o
  plural/feminino de cada uma pelas regras do VERO; grafia pelo VERO) medem a régua, o "pleno" e as dicas. Palavra válida fora
  delas é **rara** e vale o **dobro** (escolha do dono: premiar vocabulário).
- Dois jeitos de jogar (casual = meta; completista = todas), régua em **duas fases** (opção "A", 05/11/2026): até Gerânio, régua
  de pontos com uma marca por nível e "faltam N pts para Gerânio · próximo: X em M"; depois de feito, a régua fica amarela e
  conta as palavras do dia ("Gerânio ✓ · 49/131 · rumo ao pleno · faltam 82 palavras · +N raras"). Tela de fim: "N de T palavras
  do dia (P%)"; pílula do painel "✓ pts · P%"; ao fechar um tamanho, "todas de N letras!".
- **Feito = todas as palavras do dia** (28/11/2026, escolha do dono): só aí vêm a celebração e a bandeja de fim, e o jogo conta como feito
  (painel, sequência, doca, ranking). Os dias anteriores ficam como estavam; o dia de hoje que já tinha fechado pela meta antiga reabre
  (`finished = saved.done && pleno()` no `setup`, e salva de novo para o painel tirar o ✓), sem a doca embaixo da flor. Níveis: Semente, Broto, Muda, Botão, Flor, Gerânio (2/5/12/22/35% dos pontos das palavras do dia);
  Gerânio (a meta) virou só um marco: aviso "Gerânio! Agora ache todas as do dia" e a régua passa a contar as palavras. No minimalista não há
  níveis: a régua é só das palavras do dia ("5/78", "faltam 73 palavras"), desde o começo. Depois de feito
  não aparece a faixa de fim embaixo (a flor não encolhe): a régua ganha uma setinha e reabre a bandeja de fim.
- Dicas na barra das achadas, com chave Resumo | Grade (a escolha fica guardada): Resumo = quadradinhos por tamanho
  (achadas/total, em vermelho; as raras entram como quadradinhos a mais, em amarelo (--rara), com "+N" — toda palavra achada aparece) e quantas faltam por letra inicial; Grade = tabela letra inicial × tamanho (faltam) e começos de duas letras; a lâmpada
  (uma por dia) dá as 3 primeiras letras e o tamanho da mais curta que falta com 5+ letras (19/12/2026, pedido do dono: o começo de 2 letras repetia as pílulas; se só faltam de 4, a mais curta). Também mostra as palavras de ontem.
- No tabuleiro (opção "C", 07/11/2026): junto de cada letra, um número pequeno = palavras do dia que faltam começando por ela
  (✓ quando fecha; segue a letra ao embaralhar); embaixo da flor, pílulas com os começos de duas letras que faltam (só os que
  faltam; até 3 linhas, 2 em tela baixa, com rolagem).
- Botões (opção "A", 07/11/2026): só ícones redondos nos cantos da flor, na altura da base/topo da flor (`--folga`, calculada
  em `fit()`); 46px em tela baixa. Embaixo: apagar à esquerda (claro), enviar à direita (escuro). Em cima (08/11/2026):
  embaralhar à esquerda; à direita, o olho que liga/desliga as dicas do tabuleiro (números nas letras, ★, pílulas e começo
  vivo; `body.sem-dicas`, guardado em `girassol:dicas-tabuleiro`). A barra de espaço também embaralha.
- Vibração nas letras (28/11/2026): o SVG não recebe o interruptor que faz o iPhone vibrar, então `alvos()` (chamada no `fit()`) põe sobre
  cada letra uma área HTML transparente (`.pt-alvo`, `data-haptico`); no toque, a peça de verdade sob o dedo decide (`elementFromPoint`).
- Aviso ao achar palavra (14/11/2026): em duas linhas — a palavra em cima e, embaixo, os pontos ("Pangrama! +13 · todas de 7 letras!");
  os avisos (`.palavra.msg`, `.palavra.ok`) podem quebrar linha, nada cortado pela largura da tela.
- Começo vivo (07/11/2026): enquanto digita, com 1–2 letras, uma linha sob a palavra diz quantas do dia faltam com esse começo e
  os tamanhos ("DE… 3 faltam: 8, 9 (×2) letras"; nunca com 3+ letras); a pílula do começo acende e as outras apagam. ★N no alto
  do miolo = pangramas do dia que faltam (some quando acaba).
- `geranio/gerador.mjs`: flores a partir de pangramas das palavras do dia; nível = dia da semana pelo tamanho da lista (seg 30–45 …
  dom 105–150); as mesmas 7 letras não voltam em 150 dias; o miolo não repete o do dia anterior. Dias já publicados guardam as
  letras (a lista é refeita; o que o jogador achou passa para o lado certo — do dia ou rara — e nunca some). Jogo livre: `livre[nível]`.

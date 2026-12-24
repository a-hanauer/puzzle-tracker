# 🧩 Jogos do Dia

Um painel para jogar e acompanhar jogos diários, pensado para o **app instalado na tela inicial do iPhone** (PWA em tela cheia).
Tem 12 jogos próprios em português, que trocam à meia-noite, e atalhos para jogos de outros sites.

São só arquivos estáticos: sem build, sem dependências e sem servidor próprio. Publicado pelo GitHub Pages em
https://a-hanauer.github.io/puzzle-tracker/

> As decisões de design e as regras de cada jogo, com data, ficam no [`CLAUDE.md`](CLAUDE.md). Este README é o mapa geral.

## Jogos da casa

| Jogo | Pasta | O que é |
|---|---|---|
| 🥪 Sanduba | `sanduba/` | A palavra está entre duas outras (estilo Betweenle) |
| 💵 5PILA | `5pila/` | Dedução por contagem de letras (estilo Word500) |
| 🌗 Eclipse | `eclipse/` | Um sol e uma lua em cada linha, coluna e região (estilo Queens) |
| 🧶 Novelo | `novelo/` | Um fio por todas as casas, passando pelos números em ordem (estilo Zip) |
| 🟥 Mondrian | `mondrian/` | Dividir o tabuleiro em painéis retangulares (estilo Patches) |
| ☕ Cortado | `cortado/` | Café e leite em equilíbrio, com sinais = e × (estilo Tango) |
| 🧵 Cordel | `cordel/` | Palavras escondidas numa grade com forma (estilo Wend) |
| 🌺 Gerânio | `geranio/` | Palavras com as 7 letras da flor (estilo Spelling Bee) |
| 🍫 Brigadeiro | `brigadeiro/` | Inclinar a assadeira até cada doce cair na sua forminha |
| 🪡 Ponto Cruz | `cruzadinha/` | Sudoku 6×6 de dados bordados |
| 🔐 Cofre | `cofre/` | Girar os discos até cada raio ter um número de cada |
| 📜 Almanaque | `almanaque/` | Adivinhar o ano exato pelas pistas (em teste) |

Todos têm um desafio do dia igual para todo mundo, com dificuldade que sobe na semana (**segunda = nível 1, domingo = nível 7**),
e um **jogo livre** (toque longo no nome do jogo) com desafios extras que não contam nas estatísticas.

Alguns ids e chaves salvas guardam o nome antigo do jogo, para não perder progresso: 5PILA = `quinhentos`,
Mondrian = `retalhos`, Cortado = `pingado`, Gerânio = `girassol`, Cofre = `engrenagem`. As pastas `sando/`, `misto/`,
`quinhentos/`, `retalhos/`, `azulejo/`, `pingado/`, `girassol/` e `engrenagem/` só redirecionam. **Não mude um id**: o progresso é salvo por ele.

## Jogos de fora

Termo, Spotle, Betweenle, Word500, Foximax e LinkedIn (abre o app). O painel não sabe o que foi jogado no outro site:
marca como feito ao abrir pelo painel ou pelo check, e mede o tempo fora do app (aproximado).

## O painel

Barra de abas no rodapé com quatro abas:

- **Jogos** — a lista do dia, um cartão por jogo, em aberto primeiro e feitos no fim. No topo, a sequência de dias 🔥,
  quantos foram feitos hoje, o nível do dia e o tempo para os novos desafios.
- **Ranking** — grupos de amigos por código de 6 letras: Hoje, Semana e Pessoas. Os resultados sobem na hora em que a partida termina.
- **Estatísticas** — sequência, protetores de sequência ❄️, atividade (7 dias, 30 dias, 12 semanas), calendário e números de cada jogo.
- **Ajustes** — tema, modo minimalista, gerenciar jogos (adicionar, ocultar, excluir), conta na nuvem e backup (exportar/importar).

O progresso fica no `localStorage` de cada aparelho. Com a conta na nuvem (Firebase, login anônimo e e-mail/senha opcional),
ele é copiado e sincronizado entre aparelhos.

## Dois modos

- **Normal** — cada jogo com o seu tema, cores e ícones ilustrados.
- **Minimalista** (Ajustes → Modo minimalista) — mono com um acento: vermelho = agora/ativo, verde = certo/feito; números em Doto
  e texto em IBM Plex Mono; ícones em pontos, cantos retos, sem animação e sem instruções na tela.

Os dois têm claro e escuro. Mudou um jogo: conferir os dois modos nos dois temas.

## Estrutura

| Caminho | Para que serve |
|---|---|
| `index.html` | O painel (lista, Ranking, Estatísticas, Ajustes) |
| `nuvem.js` | Sincronização e ranking (Firebase, só o painel carrega de início) |
| `firestore.rules` | Cópia das regras do Firestore (publicar pela ferramenta do Firebase) |
| `sw.js` | Cache offline; a versão em `CACHE` sobe a cada publicação |
| `manifest.json`, `icon-*.png`, `apple-touch-icon*.png` | App instalável e ícones (o `-minimal` é o do modo minimalista) |
| `comum/catalogo.js` | Lista dos jogos (`BASE_GAMES`) e onde ler o progresso de cada um |
| `comum/tema.js` | Tema, modo minimalista, glifos e ícones em pontos, vibração, bandejas |
| `comum/minimal.css` | Todo o CSS do modo minimalista |
| `comum/cabecalho.css`, `cabecalho.js` | Cabeçalho, bandejas e faixa de fim comuns a todos os jogos |
| `comum/teclado.js` | Teclado dos jogos de palavras |
| `comum/proximo.js` | Fim de partida, doca de jogos e jogo livre |
| `comum/recorde.js` | Recordes, semana e grupo no fim da partida; envio do resultado ao ranking |
| `comum/dica.js`, `celebra.js` | Dica do dia e celebração de fim |
| `comum/selecao.mjs`, `acervo.mjs`, `banco.mjs` | Apoio aos geradores |
| `comum/fontes/` | IBM Plex Mono e o ":" corrigido da Doto |
| `<jogo>/index.html` | O jogo inteiro numa página |
| `<jogo>/gerador.mjs`, `motor.mjs` | Gerador dos desafios e motor (regras e resolvedor) |
| `<jogo>/desafios.json`, `livre.json` | Desafios do dia e do jogo livre |
| `proto/` | Ferramentas de desenvolvimento (não vão para a página) |

## Gerar desafios

Os desafios ficam prontos em `desafios.json`. Rodar um gerador de novo **nunca muda os dias que já saíram**.
Os jogos de lógica só aceitam desafios com solução única que saem só por dedução, sem chute.

```sh
node eclipse/gerador.mjs [dias] [tamanho] [semente]   # padrão: 730 dias
node novelo/gerador.mjs [dias] [semente]
node mondrian/gerador.mjs [dias] [semente]
node cortado/gerador.mjs [dias] [semente]
node brigadeiro/gerador.mjs [dias] [semente]
node cruzadinha/gerador.mjs [dias] [semente]          # Ponto Cruz
node cofre/gerador.mjs [dias]
node cordel/gerador.mjs [dias] [semente]
node geranio/gerador.mjs [dias]
python3 almanaque/banco.py && node almanaque/gerador.mjs [dias]   # padrão: 60 dias
```

- **Gerânio**: a lista de palavras vem de `verbetes.py` → `grafia.py` → `gerador.mjs` (fontes e argumentos no cabeçalho de cada script).
- **Almanaque**: as pistas são editadas em `almanaque/banco/*.txt` (uma por linha, da mais difícil para a mais conhecida);
  `banco.py` confere e gera `pistas.json`.
- **Sanduba e 5PILA** não têm gerador: a palavra do dia sai das listas dentro do próprio `index.html`.

## Ferramentas (`proto/`)

- `node proto/varredura.mjs` — IDs repetidos, fonte < 11 px, `alt`, `aria-label`, cores fora de variável.
- `python3 proto/contraste.py` — pares de cor com pouco contraste (lista de suspeitos).
- `node proto/bump-v.mjs [--dry-run] [asset …]` — sobe o `?v=` dos arquivos comuns em todos os HTML e o `CACHE` do `sw.js`.
- `proto/sistema.html` — referência visual do modo minimalista (cores, traços, escala, botões).

## Publicar

1. Subir a versão do cache em `sw.js` e, se mudou algo em `comum/`, o `?v=` nos HTML (`node proto/bump-v.mjs`).
2. Commit em português e push para `main`. O GitHub Pages publica sozinho.

## Instalar no iPhone

Abra o painel no Safari e use **Compartilhar → Adicionar à Tela de Início**. Cada atalho tem a própria memória: para trocar de
atalho, exporte o backup antes e importe no novo (o backup leva o grupo do ranking sem virar outra pessoa).
O ícone do modo minimalista se instala abrindo `…/puzzle-tracker/?minimal=1`.

## Créditos

- Fontes: IBM Plex Mono (OFL), Doto (Google Fonts), Caesar Dressing no Cordel (OFL).
- Dicionários do Gerânio e do Cordel: VERO (LibreOffice), fserb/pt-br, DELAS PB (NILC/USP); licenças nas pastas dos jogos.

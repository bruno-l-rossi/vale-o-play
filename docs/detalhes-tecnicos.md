# Detalhes técnicos

Pra quem mantém ou quer mexer no código. O uso no dia a dia está no [README](../README.md).

## De onde vem a nota

0. **Correção manual**: se você corrigiu o título pelo cartão (ou ele está em `extension/data/overrides.json`), a página indicada vale e nada mais é consultado.
0. **Disney+, pelo código do título**: o card traz `entity-<uuid>` no link; o Wikidata (propriedade P13902, e P7595/P7596 pros códigos antigos) liga isso direto ao RT, igual à Netflix. Se o Wikidata aponta uma página do outro tipo (minissérie guardada como filme no RT, por exemplo) e o vínculo é pelo IMDb id, ela é aceita.
0. **Netflix, pelo código do título**: todo card da Netflix tem o código do título no link (`/browse?jbv=81040344`). O Wikidata, a base aberta da Wikipédia, liga esse código direto à página do RT (81040344 → `tv/squid_game`). É o caminho mais rápido e mais certeiro: não depende do nome, então não confunde homônimos nem remakes. Desde a v5 a extensão já vem com esse mapa dentro (`extension/data/nf-map.json`, 23.869 títulos da Netflix; `extension/data/dp-map.json`, 4.548 códigos da Disney+), então a maioria dos cards nem consulta o Wikidata. Código que não está no mapa vai ao Wikidata ao vivo; os demais seguem pelo nome, nos passos abaixo. Pros títulos que seguem pelo nome, a extensão lê o tipo (filme ou série) na página pública do título da Netflix, pra não casar com um homônimo do tipo errado.
1. **TMDB (The Movie Database)** casa o nome que o streaming mostra (em português) com a obra certa. Cada candidato ganha pontos por nome exato (no título em português, no original ou no inglês), ano e tipo quando a página informa, e número de votos. Só passa quem tem confiança alta, então "Marvel" não vira "Ms. Marvel" e um homônimo obscuro não rouba o lugar da série famosa.
   Quando o TMDB não acha o nome do card, a extensão tenta variantes: sem ano entre parênteses, sem "Temporada N", sem "O Filme", sem prefixo de estúdio ("Marvel Studios'", "Disney/Pixar") e, por último, só o trecho antes de ":" (essa só vale se o título está no catálogo do serviço).
2. **Homônimos** (o filme "Animal Kingdom" e a série "Animal Kingdom", ou "Doctor Who" de 2005 e o de 2024): quando dois candidatos empatam, a extensão pergunta ao TMDB qual deles está de fato no catálogo da Netflix ou da Disney+ no Brasil e fica com esse.
3. Na mesma ida ao TMDB vêm o nome em inglês, o ano, o IMDb id e os nomes alternativos usados nos EUA e no Reino Unido.
4. **Rotten Tomatoes**, por dois caminhos ao mesmo tempo:
   - **Wikidata**: a base aberta da Wikipédia guarda, pra cada filme e série, o endereço exato da página no RT. Pelo IMDb id a extensão pega esse endereço direto, sem adivinhar nada (Round 6 → `tv/squid_game`). Resolve cerca de 9 em cada 10 títulos.
   - **Índice de busca do RT**: a mesma busca do topo do site, que devolve nome, apelidos (inclusive em português), tipo, ano e as duas notas de uma vez. Entra quando o Wikidata não conhece o título e confirma o que ele achou.
   - Se faltou alguma nota, a extensão abre a página do título no RT, que é a palavra final.
5. **Série longa sem nota de críticos** (Simpsons, NCIS, Family Guy): o RT não calcula a nota da série inteira, só a de cada temporada. A extensão faz a média das temporadas que têm nota, o mesmo critério do "Avg. Tomatometer" que o RT mostra nas séries em que calcula (conferido em 8 séries: no máximo 1 ponto de diferença). Essa nota aparece com um asterisco (🍅 85%*), e passar o mouse mostra de quantas temporadas ela veio.
6. **Reserva**: só quando o RT não tem nota nenhuma do título, o **OMDb** devolve a nota do IMDb (⭐), exigindo pelo menos 500 votos.
7. **Último recurso**: a nota de usuários do TMDB (★), exigindo pelo menos 20 votos.

### Quanto acerta (medição de dezembro de 2026, versão 5.0)

623 títulos reais dos catálogos da Netflix e da Disney+ no Brasil (TMDB, páginas 1 a 35 por popularidade, filmes e séries), sem cache, em lotes de 25 como a página pede. "v4.0.1" e "v5 só nome" mandam só o nome do card; "v5 como o card manda" manda também o código do título (Netflix sempre; Disney+ quando o Wikidata conhece) e, na Disney+, o ano e o tipo que as grades mostram.

| | v4.0.1 | v5 só nome | v5 como o card manda |
|---|---|---|---|
| Nota do Rotten Tomatoes | 84,9% | 85,1% | **85,1%** |
| Rotten Tomatoes com críticos e audiência | 77,2% | 77,0% | **76,9%** |
| Obra errada (ano casado a mais de 2 anos do real) | 8 | não contado | **2** (contado na rodada pelo nome com ano e tipo da Disney+; não recontado com os códigos) |
| Pedidos de rede | 3.258 | 3.235 | **1.269** (−61%) |
| Pedidos ao TMDB | 1.753 | 1.752 | **480** (−73%) |
| Tempo da rodada | 384 s | 360 s | **208 s** |

A nota do RT quase não sobe porque bateu no teto: dos 94 títulos que ficavam fora na v4.0.1, conferidos no próprio RT, só 9 têm nota lá (homônimos de outro ano, que a extensão recusa de propósito). O resto o RT não tem ou não avaliou. O ganho da v5 está em chegar na nota certa com menos da metade dos pedidos, o que também deixa o RT menos propenso a segurar o ritmo. 73% dos títulos da Netflix e 70% dos da Disney+ da amostra estão no mapa do pacote e vão direto pra página do RT, sem TMDB nem Wikidata.

Medições anteriores (v3.x, outubro de 2026):

458 títulos reais dos catálogos da Netflix e da Disney+ no Brasil, pelo nome em português que aparece no card (222 dos mais populares e 236 da parte menos popular do catálogo):

| | v3.0 | v3.1 | v3.2 |
|---|---|---|---|
| Nota do Rotten Tomatoes | 89,5% | 92,6% | **92,6%** |
| Rotten Tomatoes com críticos e audiência | 71,4% | 83,4% | **83,4%** |
| Caem no IMDb/TMDB/sem nota | 48 títulos | 34 títulos | **34 títulos** |
| Obra errada (homônimos) | 7 | 5 | **5** |

A v3.2 chega nas mesmas páginas do RT que a v3.1 (as 424 conferidas uma a uma), só que mais rápido e com menos pedidos. Mesmos 458 títulos, em páginas de 40 cards, sem cache:

| | v3.1 | v3.2 |
|---|---|---|
| Pedidos de rede | 2.297 | **1.400** (−39%) |
| Metade dos cards com nota em até | 5,4 s | **2,2 s** |
| 9 em cada 10 cards com nota em até | 11,2 s | **7,2 s** |

Os tempos absolutos são de um teste com o navegador em segundo plano, que segura o ritmo; no uso normal ficam menores. O que vale é a comparação. Na segunda visita, com cache, a nota aparece na hora.

Os 34 que ficam fora do RT foram conferidos um a um no próprio RT: ou o título não está lá (vários animes, novelas e realities), ou está sem nenhuma avaliação (lançamentos da semana, desenhos infantis). Os 5 casos de obra errada são remakes com o mesmo nome no mesmo serviço (A Bela e a Fera de 1991 e de 2017, ambos na Disney+): o card não mostra o ano, então não tem como saber qual é. No detalhe do título, onde o ano aparece, a extensão acerta.

## Como funciona por dentro

O content script (`content.js`) tem um adaptador por site. A Netflix e a Disney+ trocam nomes de classe CSS com frequência (foi isso que derrubou a v2.3 e outras extensões do tipo em 2026), então a detecção se apoia no que elas não conseguem mudar sem quebrar o próprio site: os links de navegação (`/browse?jbv=ID`, `/watch/ID`, `/title/ID` na Netflix; `/browse/entity-ID` na Disney+), os atributos de teste (`data-uia`, `data-testid`) e os rótulos de acessibilidade (`aria-label`).

Performance:

- Só pede nota do que está na tela ou perto dela (IntersectionObserver). Rolar a página puxa o resto.
- Observa o DOM com debounce (250ms, no máximo 1s de espera) e ignora as próprias mudanças. No player (`/watch`, `/play`) a varredura fica parada.
- Card reciclado pela Netflix (mesmo elemento, outro título) é detectado e o badge é refeito.
- Pedidos em lote: os cards que aparecem juntos viram uma consulta só ao Wikidata e um envio só ao índice de busca do RT, em vez de uma consulta por card.
- O service worker (`background.js`) resolve até 8 títulos em paralelo pelo nome, dá prioridade ao detalhe que você abriu e deduplica pedidos repetidos. Cada host tem seu limite de pedidos simultâneos (RT 4, TMDB 6) e um disjuntor: três respostas 403/429 seguidas do RT pausam as leituras por 2 minutos, em vez de insistir e piorar o bloqueio.
- Dois caches: um **mapa** (título ou código → página do RT, 90 dias) e um de **nota por página** (compartilhado entre Netflix e Disney+, com validade pela idade do título: lançamento 2 dias, até 5 anos 7 dias, mais antigo 30 dias). Reserva IMDb/TMDB: 12 h pra lançamento, 3 dias até 5 anos, 14 dias pra mais antigo. Reserva **provisória** (o RT falhou na hora): 10 minutos, e a página tenta de novo sozinha. Sem nota em lugar nenhum, 1 dia; falha de rede, 15 minutos.
- Nota vencida aparece na hora e é atualizada em segundo plano; quando a nota nova chega, as abas abertas se atualizam sozinhas.
- No detalhe do título (que informa ano e tipo), a extensão refaz a busca com essas dicas se o card tinha sido casado só pelo nome.

O popup (`popup.html` + `popup.js`) grava as preferências em `chrome.storage.sync`; o content script escuta as mudanças e aplica na hora, sem recarregar a página. O filtro compara o corte com a nota de críticos (ou audiência na falta dela; IMDb e TMDB viram %, tipo 7,4 → 74). Quando a lógica de nota muda entre versões, o `CACHE_VERSION` no `background.js` é incrementado e o cache antigo é apagado sozinho.

## Diagnóstico (se um dia os badges sumirem)

Na aba da Netflix ou da Disney+, abra o console (Cmd+Option+J) e rode:

```js
localStorage.setItem("valeoplay:debug", "1")
```

Recarregue a página. O console passa a mostrar `[Vale o Play?] N cards detectados`. Se aparecer 0 cards, o site mudou a estrutura: o lugar pra ajustar é o objeto `NETFLIX` ou `DISNEY` no `content.js` (seletores `cardSelector`, `exclude` e a função `details`). Se os cards aparecem mas sem nota, o problema está nas fontes: `algoliaSearch` (índice de busca do RT), `wikidataRtPath`, `parseRtScores` e `parseRtSeasons` no `background.js`.

Pra desligar: `localStorage.removeItem("valeoplay:debug")`.

Pra saber **por que** um título ficou sem nota do RT: o popup mostra o resumo dos últimos dias (por motivo: `rt_absent` o RT não tem o título; `no_tmdb_match` o TMDB não achou; `rt_no_score` página sem avaliações; `transient` o RT não respondeu) e o botão "Copiar títulos sem nota do RT" copia a lista (site, título, fonte, motivo, código). O estado fica só no seu navegador (`chrome.storage.local`, chaves `vop:`), nada sai da máquina.

A billboard da Netflix (o título grande do topo) é detectada por heurística, porque o DOM dela só aparece logado. Se a linha de notas não aparecer lá, ligue o debug e ajuste `NETFLIX.hero()` no `content.js`.

### Mapas offline

`extension/data/nf-map.json` e `extension/data/dp-map.json` (código do título → página do RT, nome em inglês e ano de estreia) vão no pacote. Pra atualizar antes de uma versão nova:

```bash
npm run build -- --mapas
```

Isso consulta o Wikidata (uns 20 segundos), regrava os mapas e gera os dois zips. Sem `--mapas`, só gera os zips com os mapas que já estão na pasta.

### Wikidata: servidor novo

O Wikidata está trocando o serviço de consultas: o antigo (`query.wikidata.org`) perde desempenho a partir de fevereiro de 2027 e sai do ar em 30/06/2027. A extensão já consulta primeiro o novo (`query-next.wikidata.org`) e usa o antigo como reserva. A consulta foi reescrita com um bloco por propriedade (`UNION`), porque a forma antiga, com o predicado numa variável, estoura a memória do servidor novo. Quando o antigo sair do ar, é só tirar a segunda linha de `WIKIDATA_ENDPOINTS` no `background.js`; até lá a checagem semanal avisa se um dos dois parar.

### Correções manuais

Pelo cartão do badge ("Corrigir pelo link do RT") ou editando `extension/data/overrides.json`. Formato: `{"nf:81040344": "tv/squid_game", "dp:<uuid>": "m/beauty_and_the_beast_1991", "t:disney:a bela e a fera": null}`. `null` quer dizer "sem RT, não insistir". As suas correções pelo cartão ficam em `vop:ovr` e valem antes do arquivo.

## Testes

### Checagem semanal automática

O repositório tem duas rotinas no GitHub Actions (pasta `.github/workflows`):

- **Testes**: roda os testes automáticos a cada envio pro GitHub.
- **Checagem semanal**: toda segunda de manhã, roda a extensão contra os serviços de verdade (Rotten Tomatoes, índice de busca do RT, os dois servidores do Wikidata e TMDB) com 18 títulos conhecidos. Se o RT mudar a página, trocar a chave pública do índice ou o casamento começar a errar, a rotina falha e o GitHub manda um e-mail pra você. Dá pra rodar na hora pela aba **Actions** → **Checagem semanal** → **Run workflow**. Também roda no computador com `npm run health` (mostra o status de cada fonte; se o RT recusar a sua rede ou o Wikidata estiver fora do ar ou limitando pedidos, vira aviso, não falha).

### Testes automáticos

A pasta `tests/unit/` tem testes automáticos dos dois scripts, com o HTML no formato real da Netflix, da Disney+ e do RT (capturado entre outubro e dezembro de 2026; os rótulos da Disney+ foram conferidos logado na home, Filmes, Séries, Originais, busca e detalhe). Precisa de Node 18 ou mais novo:

```bash
npm install
npm test
```

### Bench de cobertura (rede real)

`extension/bench/titulos.json` lista títulos (nome do card, site, código opcional e, quando se sabe, a página certa do RT em `expect`). Dois jeitos de rodar:

- `npm run bench` (no Terminal; `npm run -s bench -- --json` pra comparar versões): mostra quantos saíram do RT, quantos caíram no IMDb (plano B) ou TMDB (plano C), quantos acharam a página certa e os motivos.
- `extension/bench/bench.html`, aberto como página da própria extensão (`chrome-extension://<id>/bench/bench.html`, o id aparece em `chrome://extensions`): mede com o seu IP, o cache e o service worker de verdade.

Se o RT recusar a rede, `RT_alcancavel_pct` cai e o resultado diz mais da rede do que da extensão.

## Limitações

- O Rotten Tomatoes não tem API pública. A extensão usa o índice de busca que o próprio site publica e, quando falta nota, lê o HTML da página. Se o RT trocar a chave pública do índice, a extensão relê a chave nova na home do RT sozinha; se o índice cair de vez, volta pra busca HTML antiga. Se o layout da página mudar, o IMDb segura como reserva até o ajuste.
- Remake com o mesmo nome no mesmo serviço (A Bela e a Fera 1991 × 2017): no card, sem ano, fica a versão com mais votos; no detalhe do título a extensão usa o ano e acerta. Passar o mouse no badge mostra qual obra foi encontrada.
- Nota de críticos com asterisco é a média das temporadas que têm nota no RT. Quando só uma temporada tem nota (comum em série longa, em que os críticos avaliam só a estreia), a dica avisa e o troféu de aclamado não é dado.
- Título sem cadastro em lugar nenhum, ou com poucos votos (menos de 500 no IMDb e 20 no TMDB), fica sem badge.
- A chave do OMDb embutida é do plano FREE (1000 requisições por dia), mas agora ela quase não é usada: só quando o RT não tem o título. Se estourar, pegue outra grátis em [omdbapi.com/apikey.aspx](https://www.omdbapi.com/apikey.aspx) e troque `const OMDB_KEY` no `background.js`.

## Publicação (nota pra quem mantém)

Uso pessoal por enquanto: a distribuição é por este repositório. Os zips não vão pro GitHub (estão no `.gitignore`); gere com `npm run build` (saem em `dist/`) antes de instalar ou publicar. Pra instalação de 1 clique, sem Modo do desenvolvedor, o caminho é a Chrome Web Store: conta de desenvolvedor (taxa única de US$5) e revisão do Google, que costuma levar de 1 a 3 dias. Dá pra publicar como "não listado", aí só instala quem tem o link. O pacote pronto pra loja é o `dist/vale-o-play-store.zip` (só a extensão, sem o bench); os textos estão em [store/ficha-da-loja.md](../store/ficha-da-loja.md).

## Estrutura do projeto

```
extension/              a extensão: é esta pasta que o Chrome carrega
  manifest.json           configuração (Manifest V3)
  background.js           acha a obra, busca as notas, cache e fila
  content/                roda na Netflix e na Disney+
    content.js              acha os cards e o detalhe, pendura as notas, cartão, filtro
    styles.css              visual do badge, estados, cartão e filtro
  popup/                  menu da extensão (popup.html, popup.js)
  icons/                  ícones do Chrome (PNG) e os das notas (icons.js, SVG)
  data/                   mapas offline (nf-map, dp-map) e correções fixas (overrides)
  bench/                  medição dentro do Chrome e a lista de títulos (fora do pacote da loja)
tests/
  unit/                   testes sem rede, rodam a cada envio
  live/                   checagem semanal (health.js) e medição (bench.js), com rede
  helpers/                carrega o background.js fora do Chrome
scripts/                build dos pacotes e geração dos mapas
docs/                   detalhes técnicos, plano de melhorias, política de privacidade
store/                  textos e imagens da Chrome Web Store
dist/                   pacotes gerados (não vai pro GitHub)
```

Comandos, na raiz do projeto:

| Comando | O que faz |
|---|---|
| `npm test` | Testes sem rede (rode `npm install` uma vez antes) |
| `npm run health` | Checa as fontes de nota ao vivo |
| `npm run bench` | Mede a cobertura na lista de títulos |
| `npm run mapas` | Atualiza os mapas offline pelo Wikidata |
| `npm run build` | Gera os 2 zips em `dist/` |

## Histórico

- **5.0.0** (dez/2026): notas nas subpáginas da Disney+ (Filmes, Séries, Originais, abas de marca, busca, carrossel do topo, Continuar assistindo): os rótulos foram conferidos logado e a extensão agora lê o nome, o ano e o tipo do card no meio de selos ("Selo de novo filme", "Número 4", "Hulu Original Series"); antes essas páginas ficavam sem nota. Netflix: páginas públicas, "Títulos semelhantes" no detalhe e cards sem link. Badge no quadro da capa, fora do texto. Mapas offline no pacote (23.869 códigos da Netflix, 4.548 da Disney+), com nome em inglês e ano. Wikidata no servidor novo (query-next) com o antigo de reserva, consulta reescrita, nomes em "mul" lidos; endereço renomeado no RT aceito pelo índice. Resultado: 61% menos pedidos e obra errada de 8 pra 2 na medição. Popup novo: estado da aba, pausa com Alt+Shift+V, quais notas mostrar, reserva IMDb/TMDB opcional, filtro deslizante. Escondidos no armazenamento local (o sync estourava em ~195 títulos). Política de privacidade revisada. `scripts/build.sh` gera os zips.
- **4.0.1** (dez/2026): o RT renomeou o campo da nota na página do título (`score` virou `scorePercent`) e a extensão tinha parado de ler as notas de lá; volta a ler, nos dois formatos. Ano do título pela data de estreia quando o cabeçalho do RT não traz. Checagem semanal corrigida: se identifica pro Wikidata, que recusava o pedido, e trata limite de ritmo como aviso.
- **4.0.0** (nov/2026): a nota do RT passa a ser usada sempre que ele a tem, e o plano B/C só entra quando o RT realmente não tem. Falha temporária do RT vira reserva provisória de 10 minutos que se refaz sozinha (antes valia 1 dia); a página recebe a nota nova quando ela chega em segundo plano; reserva com validade pela idade do título. Disney+ pelo código do título (Wikidata P13902); Netflix com tipo (filme/série) lido da página pública; variantes de nome quando o TMDB não casa; endereço do Wikidata de outro tipo aceito quando o vínculo é pelo IMDb id; detalhe refaz o casamento com ano e tipo. Limite de pedidos por host e disjuntor do RT; cache em duas camadas (mapa + nota por página). Interface: ícones SVG próprios, estados do badge, cartão de origem com corrigir/esconder/avisar, nota na billboard da Netflix, selo "IMDb 7,8", acessibilidade por teclado e leitor de tela, filtro por tipo de nota com opção de esconder, popup com cobertura e legenda. Diagnóstico local (`via` e motivo por título), bench, mapas offline e correções manuais. Billboard da Netflix e herói da Disney+ sem teste ao vivo (detecção por heurística).
- **3.2.0** (out/2026): na Netflix, a nota vem pelo código do título no card (Wikidata), sem depender do nome: zero homônimo errado na Netflix na medição, e 7 em cada 10 títulos da Netflix sem passar pelo TMDB. Consultas em lote (Wikidata e índice do RT). Cache pela idade do título e nota vencida mostrada na hora enquanto atualiza. Página duplicada no RT (ex.: "X-Men" com e sem ano) não esconde mais a nota. Checagem semanal automática no GitHub e testes a cada envio.
- **3.1.0** (out/2026): mais títulos com nota do RT (de 89,5% pra 92,6%) e muito mais com as duas notas (de 71,4% pra 83,4%), medido em 458 títulos reais. Endereço exato do RT pelo Wikidata; índice de busca do próprio RT com apelidos em português; nomes alternativos dos EUA/RU; nota de críticos de série longa pela média das temporadas (com asterisco); desempate de homônimos pelo catálogo do serviço no Brasil; correção de filme e série com o mesmo endereço curto no RT; OMDb quase não é mais chamado.
- **3.0.0** (out/2026): a Netflix trocou a estrutura dos cards (agora `<a data-uia="standard-card" href="/browse?jbv=ID">`, sem `.title-card`) e a extensão parou de achar os títulos. Detecção reescrita sem depender de classe CSS; suporte à Disney+; busca no próprio RT (série deixa de depender de adivinhar URL); casamento no TMDB com pontuação e nome em inglês; OMDb só como reserva; carga só do que está na tela; card reciclado; cache que não guarda erro de rede por 1 dia; botão de limpar cache atualiza as abas; liga/desliga por site; testes automáticos.
- **2.3.0** (jul/2026): popup (tamanho, posição, filtro, limpar cache), troféu de aclamado, badges na busca e no preview, notas na sinopse.
- **2.2** a **1.0**: versões anteriores (RT via OMDb e raspagem da página, IMDb de reserva).

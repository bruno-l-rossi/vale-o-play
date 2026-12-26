# Política de privacidade: Vale o Play?

Última atualização: 17 de dezembro de 2026 (versão 5.0)

## O que a extensão coleta

Nenhum dado pessoal. Não há cadastro, login, analytics, cookies próprios ou identificador de usuário, e a extensão não tem servidor: tudo roda no seu navegador.

## Onde ela roda

Só nas páginas da Netflix (netflix.com) e da Disney+ (disneyplus.com). Nelas, a extensão lê o que identifica os títulos que aparecem na tela:

- o nome do título (no rótulo de acessibilidade do card ou no texto alternativo da capa);
- o código público do título que está no link do card (Netflix: `/browse?jbv=80057281`; Disney+: `/browse/entity-...`);
- quando a página mostra, o ano e se é filme ou série.

Nada mais da página é lido ou enviado: nem o seu perfil, nem o que você assistiu, nem a sua lista.

## O que a extensão envia pra fora

Pra achar a nota, a extensão envia só informações sobre os títulos visíveis na tela (nome, código do título, ano e tipo) pra estes serviços:

1. **Wikidata** (query-next.wikidata.org e query.wikidata.org): a base de dados aberta da Wikipédia. Recebe o código do título na Netflix ou na Disney+, ou o IMDb id, e devolve o endereço da página no Rotten Tomatoes. Os títulos mais comuns já vêm num mapa dentro da própria extensão (arquivos em `extension/data/`), e aí nem essa consulta acontece.
2. **Rotten Tomatoes** (rottentomatoes.com e o índice de busca dele, em algolia.net): a extensão busca o nome em inglês do título no índice do próprio Rotten Tomatoes e, quando precisa, abre a página dele pra ler as notas de críticos e audiência.
3. **TMDB** (api.themoviedb.org): recebe o nome do título pra casar com a obra certa quando o código não basta, e devolve o nome em inglês, o ano e o IMDb id. Quando dois títulos têm o mesmo nome, a extensão pede ao TMDB em quais serviços de streaming cada um está no Brasil e compara, no seu navegador, com o serviço que você está usando (essa informação não sai do navegador).
4. **Netflix** (netflix.com/title/código): a página pública do título, a mesma que qualquer pessoa abre sem login, pra saber se é filme ou série. A requisição vai sem os seus cookies.
5. **OMDb** (omdbapi.com): só quando o Rotten Tomatoes não tem o título. Recebe o IMDb id e devolve a nota do IMDb.

Nenhuma dessas requisições carrega informação sobre você: sem nome de usuário, e-mail, histórico, identificador ou cookie.

## O que fica guardado no seu navegador

Em `chrome.storage.local`, que nunca sai do seu computador:

- **Notas**: até 30 dias (2 dias pra lançamentos, que mudam mais). Uma nota vencida pode aparecer por mais 30 dias enquanto a nova chega.
- **Endereço do título no RT**: 90 dias. Tipo (filme ou série) de um código da Netflix: 180 dias.
- **Estatísticas de cobertura**: contagem por dia dos últimos 14 dias (quantos títulos vieram do RT, da reserva ou sem nota) e a lista dos últimos 300 títulos sem nota do RT, pro menu "Cobertura". Ficam só no seu navegador; o botão "Copiar títulos sem nota" copia essa lista pra sua área de transferência, e só você decide onde colar.
- **Correções** que você fez pelo link do RT e **títulos com a nota escondida**.

Em `chrome.storage.sync`, que o Chrome sincroniza entre os seus próprios dispositivos: as preferências de exibição (sites, quais notas, reserva IMDb/TMDB, tamanho, canto, filtro, pausa).

Os botões do menu apagam isso quando você quiser: "Limpar cache de notas" apaga notas e endereços; "Zerar estatísticas" apaga a cobertura e a lista; "Mostrar todas as notas de novo" esvazia a lista de escondidos. Remover a extensão apaga tudo.

## Avisar um problema

"Avisar um problema" (no menu) e "Nota errada? Avisar" (no card) abrem uma issue **pública** no GitHub, que você revisa e envia com a sua conta do GitHub. O texto que já vem preenchido tem só a versão da extensão, o site e, no caso do card, o título, o código dele e a nota que apareceu. Nada é enviado sem você clicar em enviar no GitHub.

## Contato

Dúvidas: abra uma issue em [github.com/bruno-l-rossi/vale-o-play](https://github.com/bruno-l-rossi/vale-o-play) ou escreva pra rideblan33@gmail.com.

---

# Privacy policy: Vale o Play? (English)

Last updated: December 17, 2026 (version 5.0)

The extension collects no personal data. There is no sign-up, analytics, cookies or user identifier, and there is no extension server: everything runs in your browser.

It runs only on Netflix (netflix.com) and Disney+ (disneyplus.com) pages, where it reads what identifies the titles on screen: the title name, the public title code in the card link (Netflix `/browse?jbv=...`, Disney+ `/browse/entity-...`) and, when the page shows it, the year and whether it is a movie or a series. Nothing else on the page is read or sent.

To find ratings it sends only that title information to: Wikidata (query-next.wikidata.org and query.wikidata.org), which maps the Netflix or Disney+ code, or the IMDb id, to the Rotten Tomatoes page (common titles come in a map bundled with the extension, so no request is made); Rotten Tomatoes (rottentomatoes.com and its search index at algolia.net), for critic and audience scores; TMDB (api.themoviedb.org), to match the work, get its English name, year and IMDb id and, for titles sharing a name, the Brazilian streaming services each one is on, compared locally with the service you are using; Netflix's public title page (netflix.com/title/code, sent without your cookies), to tell a movie from a series; and OMDb (omdbapi.com), only when Rotten Tomatoes has no entry, for the IMDb rating. These requests carry no information about you.

Stored in chrome.storage.local, never leaving your computer: ratings (up to 30 days, 2 for new releases, plus up to 30 days of stale display while refreshing), Rotten Tomatoes addresses (90 days), Netflix movie/series type (180 days), coverage statistics (daily counts for 14 days and the last 300 titles without a Rotten Tomatoes score), your corrections and your hidden titles. Stored in chrome.storage.sync, synced by Chrome across your own devices: display preferences. Popup buttons clear the rating cache, the statistics and the hidden list; removing the extension deletes everything.

"Report a problem" and "Wrong score? Report" open a public GitHub issue that you review and submit with your own GitHub account. The prefilled text holds only the extension version, the site and, from a card, the title, its code and the score shown.

Questions: open an issue at github.com/bruno-l-rossi/vale-o-play or email rideblan33@gmail.com.

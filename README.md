# Vale o Play? 🍅🍿

Extensão de Chrome que mostra a nota do Rotten Tomatoes direto na capa de cada filme e série da **Netflix** e da **Disney+**.

Você bate o olho e já sabe se vale o play. É grátis, sem cadastro e sem configurar nada.

## Como instalar

1. [Baixe a extensão aqui](https://github.com/bruno-l-rossi/vale-o-play/archive/refs/heads/main.zip) e descompacte o arquivo.
2. No Chrome, abra `chrome://extensions`.
3. Ligue o **Modo do desenvolvedor**, no canto superior direito.
4. Clique em **Carregar sem compactação** e escolha a pasta `extension`, que fica dentro da `vale-o-play-main`.
5. Abra a Netflix ou a Disney+. As notas aparecem em poucos segundos.

Não apague a pasta depois: o Chrome usa os arquivos dela.

## O que cada nota quer dizer

| Na capa | Significa |
|---|---|
| 🍅 85% | Nota dos críticos |
| 🍿 90% | Nota do público |
| Mancha verde ou copo cinza | Abaixo de 60% |
| 🏆 e borda dourada | Aclamado: críticos e público acima de 90%, ou IMDb acima de 9 |
| 🍅 85%* | Média das temporadas, em série que não tem nota geral |
| IMDb 7,8 ou TMDB 7,4 | O Rotten Tomatoes não tem nota, então vem dessas fontes |

Capa sem nada: nenhuma das fontes tem nota confiável.

## O que dá pra fazer

- **Clicar na nota** abre a página do título no site de onde ela veio.
- **Passar o mouse na nota** mostra qual obra foi encontrada. Ali você também corrige, esconde ou avisa uma nota errada.
- **Alt+Shift+V** pausa e volta com as notas.

No ícone da extensão, você escolhe:

- em quais sites as notas aparecem
- se quer ver críticos, público ou os dois
- o tamanho da nota e o canto da capa
- um filtro que apaga ou esconde os títulos abaixo da nota que você definir

As notas aparecem na página inicial, na busca, nos gêneros e na página de cada título.

## Dúvidas comuns

**As notas não apareceram.** Recarregue a página. Se continuar, clique no ícone da extensão e veja se ela está pausada ou se o site está desligado.

**A nota é de outro filme.** Acontece com remakes de mesmo nome. Passe o mouse na nota e use "Corrigir pelo link do RT".

**Como atualizo?** Baixe de novo, troque os arquivos da pasta antiga pelos novos e clique em ↻ no card da extensão, em `chrome://extensions`. Depois recarregue a aba da Netflix ou da Disney+.

**Meus dados ficam seguros?** A extensão não coleta nenhum dado seu. Ela só consulta informações dos títulos que estão na tela, como o nome e o ano. Veja a [política de privacidade](docs/politica-privacidade.md).

**Achei um problema.** [Conte aqui](https://github.com/bruno-l-rossi/vale-o-play/issues/new).

---

Quer mexer no código? Veja os [detalhes técnicos](docs/detalhes-tecnicos.md).

Projeto independente, sem vínculo com Netflix, Disney+ ou Rotten Tomatoes. Usa a API do TMDB, mas não é endossado nem certificado por ele.

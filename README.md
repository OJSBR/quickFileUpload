# Quick file upload (quickFileUpload)

![Version](https://img.shields.io/badge/version-5.0.0.0-blue) ![OJS](https://img.shields.io/badge/OJS-3.5-green) ![OMP](https://img.shields.io/badge/OMP-3.5-green)

**⬇️ Install package:** [OJS / OMP 3.5](https://github.com/OJSBR/quickFileUpload/releases/download/5.0.0.0/quickFileUpload-5.0.0.0.tar.gz) — or browse all [Releases](../../releases).

Makes the upload of a file in the workflow of the [Public Knowledge Project](https://pkp.sfu.ca) applications a single step, and selects the primary language of the article in the language field of a new galley.

[Português](#português)

## Why

The "Upload File" window of the workflow (production ready files, copyedited files, revisions, galley files and the other file lists) is a wizard of three steps. After each upload the editor presses "Continue", then "Continue" again on the details, which most of the time only repeat the file name, and then "Complete". A galley also starts with the language of the editor's interface selected, not the language of the article.

## How it works

- As soon as the file is on the server, the plugin presses the wizard's own "Continue" button; on the details step, when there is nothing but the file name, it presses "Continue" again, and then "Complete". The window closes with the file in the list, as if the editor had pressed the three buttons.
- It stops and leaves the wizard as it is whenever there is something to decide: the core asks whether the file is a revision of another one, or the details step has more than the name (artwork caption and credit, supplementary file metadata, dependent files such as the images of an HTML galley). A validation error also stops it, on its step.
- A box "Review the details before completing" below the upload form keeps the wizard step by step for whoever prefers it. The choice is kept in the browser.
- A new galley gets the primary language of the article selected in its language field. It can be changed; a galley being edited keeps its own language. (OJS only: in OMP the publication formats have no language field.)
- Nothing in the core is replaced: a script on the backend pages that listens to the events the wizard already has, and the display hook of the galley form.

## Compatibility

| Plugin | OJS | OMP |
|---|---|---|
| 5.0.0.0 | 3.5.0-x | 3.5.0-x |

One package for OJS and OMP, which share the upload wizard. Tested in OJS 3.5.0-7 and OMP 3.5.0-7.

## Installation

Upload the release package in Settings > Website > Plugins > Upload a new plugin, or extract it to `plugins/generic/quickFileUpload` and run `php lib/pkp/tools/installPluginVersion.php plugins/generic/quickFileUpload/version.xml`. Then enable "Quick file upload" in the journal or press.

## Tests

- `tests/`: unit tests for the language preset of a new galley, for what the plugin relies on in the core of the running application (wizard, its button and events, galley form) and for the translations (38 locales, the same keys as `en`).
- `cypress/tests/functional/`: the wizard finishing by itself after an upload (file in the submission), the box that keeps the steps, and the language of a new galley.
- Tested by hand in OJS 3.5.0-7 and OMP 3.5.0-7: upload in one step in the production files, the box that keeps the steps, cancel, a new galley with the language of the article, no error in the browser console or the PHP log.

## Credits

Developed by [OJSBR](https://ojsbr.com). The upload wizard and the galley form are part of OJS and OMP, by the [Public Knowledge Project](https://pkp.sfu.ca).

## AI use

Generative AI was used for testing and review.

## License

GNU GPL v3. See `docs/COPYING`.

---

## Português

# Envio rápido de arquivos (quickFileUpload)

Faz o envio de um arquivo no fluxo editorial das aplicações do [Public Knowledge Project](https://pkp.sfu.ca) numa etapa só, e já seleciona o idioma principal do artigo no idioma de uma nova composição final.

### Por quê

A janela "Enviar arquivo" do fluxo (arquivos prontos para editoração, arquivos editados, revisões, arquivos de composição final e as outras listas) é um assistente de três passos. A cada envio o editor clica em "Continuar", de novo em "Continuar" nos detalhes, que quase sempre só repetem o nome do arquivo, e em "Concluir". A composição final também começa com o idioma da interface do editor selecionado, e não o idioma do artigo.

### Como funciona

- Assim que o arquivo chega ao servidor, o plugin clica no próprio botão "Continuar" do assistente; nos detalhes, quando só há o nome do arquivo, clica em "Continuar" de novo, e depois em "Concluir". A janela fecha com o arquivo na lista, como se o editor tivesse clicado nos três botões.
- Ele para e deixa o assistente como está sempre que há algo a decidir: o núcleo pergunta se o arquivo é revisão de outro, ou os detalhes têm mais que o nome (legenda e crédito de imagem, metadados de arquivo suplementar, arquivos dependentes como as imagens de uma composição HTML). Erro de validação também para, no passo em que ocorreu.
- A caixa "Revisar os detalhes antes de concluir", abaixo do formulário de envio, mantém o assistente passo a passo para quem preferir. A escolha fica gravada no navegador.
- Uma nova composição final já vem com o idioma principal do artigo selecionado no campo de idioma. Dá para trocar; composição em edição mantém o próprio idioma. (Só no OJS: no OMP os formatos de publicação não têm campo de idioma.)
- Nada do núcleo é substituído: um script nas páginas do painel que escuta os eventos que o assistente já tem, e o gancho de exibição do formulário da composição final.

### Compatibilidade

| Plugin | OJS | OMP |
|---|---|---|
| 5.0.0.0 | 3.5.0-x | 3.5.0-x |

Um pacote só para OJS e OMP, que usam o mesmo assistente de envio. Testado no OJS 3.5.0-7 e no OMP 3.5.0-7.

### Instalação

Pacote para instalar: [OJS e OMP 3.5](https://github.com/OJSBR/quickFileUpload/releases/download/5.0.0.0/quickFileUpload-5.0.0.0.tar.gz).

Envie o pacote da versão em Configurações > Website > Plugins > Enviar novo plugin, ou extraia em `plugins/generic/quickFileUpload` e rode `php lib/pkp/tools/installPluginVersion.php plugins/generic/quickFileUpload/version.xml`. Depois ative "Envio rápido de arquivos" na revista ou na editora.

### Testes

- `tests/`: testes unitários do idioma de uma nova composição final, do que o plugin usa do núcleo da aplicação em execução (assistente, botão e eventos dele, formulário da composição) e das traduções (38 idiomas, as mesmas chaves do `en`).
- `cypress/tests/functional/`: o assistente terminando sozinho depois do envio (arquivo na submissão), a caixa que mantém os passos e o idioma de uma nova composição final.
- Testado à mão no OJS 3.5.0-7 e no OMP 3.5.0-7: envio numa etapa nos arquivos de editoração, a caixa que mantém os passos, cancelar, nova composição final com o idioma do artigo, nenhum erro no console do navegador nem no log do PHP.

### Créditos

Desenvolvido pela [OJSBR](https://ojsbr.com). O assistente de envio e o formulário da composição final fazem parte do OJS e do OMP, do [Public Knowledge Project](https://pkp.sfu.ca).

### Uso de IA

IA generativa para testes e revisão.

### Licença

GNU GPL v3. Veja `docs/COPYING`.

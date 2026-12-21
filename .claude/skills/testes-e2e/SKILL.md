---
name: testes-e2e
description: Use ao criar ou alterar testes E2E (Playwright) do Salva Livros, em front-end/salva-livros/e2e/. Ensina pré-requisitos, onde ficam page objects e dados de teste, o padrão de seletores e esperas, como derivar cenários e o checklist para considerar um teste pronto.
---

# Testes E2E (Playwright)

Os arquivos ficam em `front-end/salva-livros/e2e/`; a config é `front-end/salva-livros/playwright.config.ts` (`fullyParallel`, `baseURL` 4200, sobe o `ng serve` sozinho e reaproveita um já aberto). Exemplos e o procedimento de "quebrar para ver vermelho" estão em [exemplos.md](exemplos.md).

## Pré-requisitos e como rodar
- Backend no ar (padrão `localhost:8080`; outro endereço vai em `E2E_API_URL`, que só a limpeza usa) e, de preferência, apontando para um banco descartável (`DB_URL=...salvalivros_test`): o e2e grava dados de verdade no banco do backend.
- Duas contas de teste já criadas (cadastro é fechado; comando `--criar-usuario`, veja o README) e as variáveis `E2E_LOGIN`, `E2E_SENHA`, `E2E_LOGIN_2`, `E2E_SENHA_2`. Sem elas `fixtures/credenciais.ts` lança erro explicando.
- Os testes de repository do backend esvaziam a tabela `usuario`: se rodarem no mesmo banco, as contas somem e o login falha (401). Recrie as contas.
- Rodar: `cd front-end/salva-livros && npm run test:e2e`; um teste só: `npx playwright test -g "trecho do nome"`; tipos: `npx tsc -p e2e/tsconfig.json --noEmit`.

## Onde fica cada coisa
- `pages/*.page.ts`: um page object por tela (login, lista, cadastro/edição, cabeçalho). Crie um novo ao testar uma tela nova; estenda o existente ao ganhar ação ou elemento na mesma tela. Só locators e ações: **nunca `expect` dentro de page object**; as asserções ficam visíveis no teste.
- `fixtures/livro-test-data.ts`: `criarDadosLivro(sufixo)` gera dados únicos (título `Livro E2E <id>`, ISBN `isbn-e2e-<id>`); `valoresDaLinha(dados)` dá o texto esperado de cada célula. Para variar um campo: `{ ...criarDadosLivro(), isbn: '' }`.
- `fixtures/api-livros.ts`: `livrosDaApi(request)` lista os livros da sessão de `page.request`, para afirmar ausência sobre os dados do servidor (sem `expect`; falha se a API não responder 2xx).
- `fixtures/credenciais.ts`: `usuarioDeTeste()` (quase todos os testes) e `outroUsuarioDeTeste()` (isolamento).
- `global-teardown.ts`: roda uma vez ao fim, entra pela API com as duas contas e apaga os livros com ISBN `isbn-e2e-` **ou** título `Livro E2E `. Todo livro criado em teste deve vir de `criarDadosLivro` (ou usar esses prefixos), senão fica no banco. Não apaga usuários. Se surgir outro tipo de dado, estenda o teardown.

## Seletores e esperas
- Prefira `getByRole` e `getByLabel` (com `exact: true` quando o nome pode ser substring de outro); CSS só onde não há papel acessível (hoje só `.usuario`).
- Proibido `waitForTimeout`. Use asserções que esperam sozinhas: `toHaveURL`, `toBeVisible`, `toHaveText`, `toHaveCount`.
- Depois de uma ação que navega (login, salvar), espere `toHaveURL` antes da próxima ação; sem isso a corrida faz o teste falhar de vez em quando.
- Para afirmar **ausência**, não basta `toHaveCount(0)` depois de esperar a tela: uma listagem quebrada e vazia também passa. Crie um **livro de controle** e confirme que ele aparece (na tela e em `livrosDaApi`); só então afirme que o outro não está, olhando os dados da API (`livros.filter(l => l.titulo === x.titulo || l.isbn === x.isbn)` igual a `[]`). Compare só `titulo` e `isbn`, únicos por teste. Em `/catalogo/novo` não há tabela e `toHaveCount(0)` passa sempre.
- Confira **valores**, não quantidades: `toHaveText(valoresDaLinha(dados))` nas células, `toHaveValue` nos campos. Contar linhas não detecta dado errado.
- Diálogo de confirmação: `page.once('dialog', d => d.accept())` antes do clique (já está em `excluir`).

## Como derivar cenários
- **Campos de `LivroRequest`:** `titulo`, `autor`, `categoria` obrigatórios (`@NotBlank`); `editora` e `isbn` opcionais. Partições: vazio, só espaços, válido e, no limite, o tamanho máximo (colunas são `varchar(255)`: teste 255 e 256 caracteres). Vazio nos obrigatórios é barrado pelo formulário ("Informe o título."), sem chamar a API; só espaços passa pelo formulário e deve ser recusado pela API (alerta "Não foi possível salvar. Verifique os campos obrigatórios."). Confirme cada comportamento rodando antes de afirmá-lo; se um limite expuser erro 500, é bug a reportar, e não comportamento a gravar no teste.
- **ISBN repetido:** `409` por usuário. Mesmo usuário repetindo ao cadastrar e ao editar mostra o alerta "Já existe um livro com esse ISBN."; usuários diferentes podem repetir; vários livros sem ISBN são permitidos.
- **Isolamento entre contas:** o usuário 1 cria o livro, e uma segunda `browser.newContext()` entra como usuário 2, cria um livro próprio (controle) e **não** vê o do usuário 1, nem na tela nem em `livrosDaApi(paginaDoOutro.request)`. Pela API, ler, editar ou excluir o livro de outro usuário responde `404` (só afirme isso na tela depois de ver o que ela mostra).
- **Sessão expirada** (`describe('Sessão expirada')`): apague **só** o cookie da sessão (`context.clearCookies({ name: 'JSESSIONID' })`); apagar todos tira o `XSRF-TOKEN` e a escrita volta `403`, que não leva ao login (o interceptor só trata `401`). Cubra o caso com recarga (o guard consulta `/auth/eu`) e o sem recarga (navegação interna, e só a chamada à API, ao salvar, recebe o `401`); neste, confira também que nada foi gravado. Guard e interceptor se cobrem: quebrar só um dos dois não deixa um teste vermelho.
- Para cada regra, pense no cenário **negativo** além do feliz.

## Checklist antes de dar o teste por pronto
1. Independente da ordem e do paralelismo: cria os próprios dados únicos e não depende de outro teste.
2. Limpa o que cria: usa `criarDadosLivro` (o teardown apaga) e conferiu o banco depois da suíte.
3. Tem cenário negativo ao lado do feliz.
4. Compara valores, não só contagens, e as asserções estão no teste, não no page object.
5. Sem `waitForTimeout` e sem esperas implícitas por tempo.
6. **Falha quando deveria:** quebre de propósito o comportamento testado e veja o teste ficar vermelho; depois restaure (procedimento seguro em [exemplos.md](exemplos.md)).
7. `npx tsc -p e2e/tsconfig.json --noEmit` sem erros e a suíte inteira verde.

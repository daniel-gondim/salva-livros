import { BrowserContext, expect, test } from '@playwright/test';
import { livrosDaApi } from './fixtures/api-livros';
import { outroUsuarioDeTeste, usuarioDeTeste } from './fixtures/credenciais';
import { criarDadosLivro, valoresDaLinha } from './fixtures/livro-test-data';
import { CabecalhoPage } from './pages/cabecalho.page';
import { CadastroLivroPage } from './pages/cadastro-livro.page';
import { ListaLivrosPage } from './pages/lista-livros.page';
import { LoginPage } from './pages/login.page';

test.describe('Autenticação', () => {
  test('deve redirecionar para o login quem não está logado', async ({ page }) => {
    await page.goto('/catalogo');

    await expect(page).toHaveURL(/\/login$/);
  });

  test('deve entrar com login e senha corretos', async ({ page }) => {
    const credenciais = usuarioDeTeste();

    await new LoginPage(page).entrar(credenciais);

    await expect(page).toHaveURL(/\/catalogo$/);
    await expect(new CabecalhoPage(page).usuarioLogado(credenciais.login)).toBeVisible();
  });

  test('deve recusar senha incorreta e permanecer no login', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await loginPage.entrar({ ...usuarioDeTeste(), senha: 'senha-incorreta-e2e' });

    await expect(loginPage.mensagemDeErro).toHaveText('Login ou senha inválidos.');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('deve manter a sessão ao recarregar a página', async ({ page }) => {
    const credenciais = usuarioDeTeste();
    await new LoginPage(page).entrar(credenciais);
    await expect(page).toHaveURL(/\/catalogo$/);

    await page.reload();

    await expect(page).toHaveURL(/\/catalogo$/);
    await expect(new CabecalhoPage(page).usuarioLogado(credenciais.login)).toBeVisible();
  });

  test('deve voltar ao login ao sair e bloquear o catálogo', async ({ page }) => {
    await new LoginPage(page).entrar(usuarioDeTeste());
    await expect(page).toHaveURL(/\/catalogo$/);

    await new CabecalhoPage(page).sair();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/catalogo');
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe('Sessão expirada', () => {
  // Só o cookie da sessão some, como no vencimento real; o XSRF-TOKEN permanece. Apagar todos os
  // cookies faria a escrita ser recusada por CSRF (403) antes de a autenticação ser avaliada, e o
  // sistema só leva ao login nos casos de 401.
  async function expirarSessao(contexto: BrowserContext): Promise<void> {
    await contexto.clearCookies({ name: 'JSESSIONID' });
  }

  test('deve voltar ao login ao recarregar a página com a sessão expirada', async ({ page, context }) => {
    await new LoginPage(page).entrar(usuarioDeTeste());
    await expect(page).toHaveURL(/\/catalogo$/);

    await expirarSessao(context);
    await page.reload();

    await expect(page).toHaveURL(/\/login$/);
    await page.goto('/catalogo');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('deve voltar ao login e não gravar o livro quando a sessão expira durante o cadastro', async ({ page, context }) => {
    const controle = criarDadosLivro('-controle');
    const dados = criarDadosLivro();
    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);
    await new LoginPage(page).entrar(usuarioDeTeste());
    await expect(page).toHaveURL(/\/catalogo$/);
    // Livro de controle, gravado antes da expiração: prova depois que a consulta devolve dados.
    await cadastroLivro.cadastrar(controle);
    await expect(page).toHaveURL(/\/catalogo$/);

    // Navegação interna, sem recarregar: o Angular ainda acha que há alguém logado.
    await listaLivros.irParaNovoLivro();
    await expect(page).toHaveURL(/\/catalogo\/novo$/);
    await cadastroLivro.preencher(dados);
    await expirarSessao(context);
    await cadastroLivro.salvar();

    await expect(page).toHaveURL(/\/login$/);

    // Entrando de novo, o livro não pode ter sido gravado. O de controle aparece na lista, o que
    // garante que a ausência do outro vem de a listagem estar funcionando.
    await new LoginPage(page).entrar(usuarioDeTeste());
    await expect(page).toHaveURL(/\/catalogo$/);
    await expect(listaLivros.celulasDoLivro(controle.titulo)).toHaveText(valoresDaLinha(controle));
    await expect(listaLivros.linhaDoLivro(dados.titulo)).toHaveCount(0);

    const livros = await livrosDaApi(page.request);
    expect(livros.map((livro) => livro.titulo)).toContain(controle.titulo);
    expect(livros.filter((livro) => livro.titulo === dados.titulo || livro.isbn === dados.isbn)).toEqual([]);
  });
});

test.describe('Catálogo de livros', () => {
  test.beforeEach(async ({ page }) => {
    await new LoginPage(page).entrar(usuarioDeTeste());
    await expect(page).toHaveURL(/\/catalogo$/);
  });

  test('deve cadastrar um livro com sucesso', async ({ page }) => {
    const dados = criarDadosLivro();
    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);

    await cadastroLivro.cadastrar(dados);

    await expect(page).toHaveURL(/\/catalogo$/);
    await expect(listaLivros.celulasDoLivro(dados.titulo)).toHaveText(valoresDaLinha(dados));
  });

  test('deve cadastrar um livro só com os campos obrigatórios', async ({ page }) => {
    const minimo = { ...criarDadosLivro('-minimo'), editora: '', isbn: '' };
    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);

    await cadastroLivro.cadastrar(minimo);
    await expect(page).toHaveURL(/\/catalogo$/);
    await expect(listaLivros.celulasDoLivro(minimo.titulo)).toHaveText(valoresDaLinha(minimo));

    await listaLivros.irParaEditar(minimo.titulo);
    await expect(cadastroLivro.campos.editora).toHaveValue('');
    await expect(cadastroLivro.campos.isbn).toHaveValue('');
  });

  test('deve listar os livros cadastrados', async ({ page }) => {
    const primeiroLivro = criarDadosLivro('-primeiro');
    const segundoLivro = criarDadosLivro('-segundo');
    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);

    await cadastroLivro.cadastrar(primeiroLivro);
    await expect(page).toHaveURL(/\/catalogo$/);
    await cadastroLivro.cadastrar(segundoLivro);
    await expect(page).toHaveURL(/\/catalogo$/);

    await expect(listaLivros.celulasDoLivro(primeiroLivro.titulo)).toHaveText(valoresDaLinha(primeiroLivro));
    await expect(listaLivros.celulasDoLivro(segundoLivro.titulo)).toHaveText(valoresDaLinha(segundoLivro));
  });

  test('deve carregar os dados do livro no formulário de edição', async ({ page }) => {
    const dados = criarDadosLivro();
    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);

    await cadastroLivro.cadastrar(dados);
    await listaLivros.irParaEditar(dados.titulo);

    await expect(cadastroLivro.campos.titulo).toHaveValue(dados.titulo);
    await expect(cadastroLivro.campos.autor).toHaveValue(dados.autor);
    await expect(cadastroLivro.campos.categoria).toHaveValue(dados.categoria);
    await expect(cadastroLivro.campos.editora).toHaveValue(dados.editora);
    await expect(cadastroLivro.campos.isbn).toHaveValue(dados.isbn);
  });

  test('deve editar todos os campos de um livro existente', async ({ page }) => {
    const dados = criarDadosLivro();
    const dadosAtualizados = criarDadosLivro('-editado');
    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);

    await cadastroLivro.cadastrar(dados);
    await listaLivros.irParaEditar(dados.titulo);
    await cadastroLivro.preencher(dadosAtualizados);
    await cadastroLivro.salvar();

    await expect(page).toHaveURL(/\/catalogo$/);
    await expect(listaLivros.celulasDoLivro(dadosAtualizados.titulo)).toHaveText(valoresDaLinha(dadosAtualizados));
    await expect(listaLivros.linhaDoLivro(dados.titulo)).toHaveCount(0);
  });

  // PUT é substituição completa: editar só o título não pode apagar os demais campos.
  test('deve preservar os demais campos ao editar apenas o título', async ({ page }) => {
    const dados = criarDadosLivro();
    const dadosAtualizados = { ...dados, titulo: `${dados.titulo}-editado` };
    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);

    await cadastroLivro.cadastrar(dados);
    await listaLivros.irParaEditar(dados.titulo);
    await cadastroLivro.preencher({ titulo: dadosAtualizados.titulo });
    await cadastroLivro.salvar();

    await expect(page).toHaveURL(/\/catalogo$/);
    await expect(listaLivros.celulasDoLivro(dadosAtualizados.titulo)).toHaveText(valoresDaLinha(dadosAtualizados));
    await expect(listaLivros.linhaDoLivro(dados.titulo)).toHaveCount(0);
  });

  test('deve excluir um livro e manter os demais', async ({ page }) => {
    const dados = criarDadosLivro();
    const controle = criarDadosLivro('-controle');
    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);

    await cadastroLivro.cadastrar(controle);
    await expect(page).toHaveURL(/\/catalogo$/);
    await cadastroLivro.cadastrar(dados);
    await expect(page).toHaveURL(/\/catalogo$/);
    await expect(listaLivros.celulasDoLivro(dados.titulo)).toHaveText(valoresDaLinha(dados));

    await listaLivros.excluir(dados.titulo);

    // O livro de controle continua na lista: a ausência do excluído não vem de uma lista quebrada
    // ou vazia, e a exclusão não levou outros livros junto.
    await expect(listaLivros.celulasDoLivro(controle.titulo)).toHaveText(valoresDaLinha(controle));
    await expect(listaLivros.linhaDoLivro(dados.titulo)).toHaveCount(0);

    const livros = await livrosDaApi(page.request);
    expect(livros.map((livro) => livro.titulo)).toContain(controle.titulo);
    expect(livros.filter((livro) => livro.titulo === dados.titulo || livro.isbn === dados.isbn)).toEqual([]);
  });
});

test.describe('Livros por usuário', () => {
  test('um usuário não deve ver os livros de outro', async ({ page, browser }) => {
    const livro = criarDadosLivro();
    await new LoginPage(page).entrar(usuarioDeTeste());
    await expect(page).toHaveURL(/\/catalogo$/);
    await new CadastroLivroPage(page).cadastrar(livro);
    await expect(new ListaLivrosPage(page).celulasDoLivro(livro.titulo)).toHaveText(valoresDaLinha(livro));

    const contextoDoOutro = await browser.newContext();
    const paginaDoOutro = await contextoDoOutro.newPage();
    await new LoginPage(paginaDoOutro).entrar(outroUsuarioDeTeste());
    await expect(paginaDoOutro).toHaveURL(/\/catalogo$/);

    // O outro usuário tem um livro próprio: a lista dele funciona e traz dados, então a ausência
    // do livro do primeiro não pode ser só uma listagem quebrada e vazia.
    const livroDoOutro = criarDadosLivro('-do-outro');
    await new CadastroLivroPage(paginaDoOutro).cadastrar(livroDoOutro);
    await expect(paginaDoOutro).toHaveURL(/\/catalogo$/);
    const listaDoOutro = new ListaLivrosPage(paginaDoOutro);
    await expect(listaDoOutro.celulasDoLivro(livroDoOutro.titulo)).toHaveText(valoresDaLinha(livroDoOutro));
    await expect(listaDoOutro.linhaDoLivro(livro.titulo)).toHaveCount(0);

    const livrosDoOutro = await livrosDaApi(paginaDoOutro.request);
    expect(livrosDoOutro.map((l) => l.titulo)).toContain(livroDoOutro.titulo);
    expect(livrosDoOutro.filter((l) => l.titulo === livro.titulo || l.isbn === livro.isbn)).toEqual([]);

    await contextoDoOutro.close();
  });

  test('o mesmo ISBN deve poder existir em usuários diferentes', async ({ page, browser }) => {
    const livro = criarDadosLivro();
    await new LoginPage(page).entrar(usuarioDeTeste());
    await expect(page).toHaveURL(/\/catalogo$/);
    await new CadastroLivroPage(page).cadastrar(livro);
    await expect(page).toHaveURL(/\/catalogo$/);

    const contextoDoOutro = await browser.newContext();
    const paginaDoOutro = await contextoDoOutro.newPage();
    await new LoginPage(paginaDoOutro).entrar(outroUsuarioDeTeste());
    await expect(paginaDoOutro).toHaveURL(/\/catalogo$/);
    await new CadastroLivroPage(paginaDoOutro).cadastrar(livro);

    await expect(paginaDoOutro).toHaveURL(/\/catalogo$/);
    await expect(new ListaLivrosPage(paginaDoOutro).celulasDoLivro(livro.titulo)).toHaveText(valoresDaLinha(livro));

    await contextoDoOutro.close();
  });
});

test.describe('Erros de cadastro', () => {
  test.beforeEach(async ({ page }) => {
    await new LoginPage(page).entrar(usuarioDeTeste());
    await expect(page).toHaveURL(/\/catalogo$/);
  });

  test('deve avisar que o ISBN já existe ao cadastrar um ISBN duplicado', async ({ page }) => {
    const primeiroLivro = criarDadosLivro();
    const segundoLivro = criarDadosLivro('-duplicado');
    segundoLivro.isbn = primeiroLivro.isbn;

    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);

    await cadastroLivro.cadastrar(primeiroLivro);
    await expect(page).toHaveURL(/\/catalogo$/);

    await cadastroLivro.cadastrar(segundoLivro);

    await expect(page).toHaveURL(/\/catalogo\/novo$/);
    await expect(page.getByRole('alert')).toHaveText('Já existe um livro com esse ISBN.');

    // A verificação de ausência precisa rodar na listagem: em /catalogo/novo
    // não há tabela, então toHaveCount(0) passaria sempre.
    await listaLivros.ir();
    await expect(listaLivros.celulasDoLivro(primeiroLivro.titulo)).toHaveText(valoresDaLinha(primeiroLivro));
    await expect(listaLivros.linhaDoLivro(segundoLivro.titulo)).toHaveCount(0);
  });

  test('deve avisar que o ISBN já existe ao editar um livro para o ISBN de outro', async ({ page }) => {
    const livroA = criarDadosLivro('-a');
    const livroB = criarDadosLivro('-b');
    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);

    await cadastroLivro.cadastrar(livroA);
    await expect(page).toHaveURL(/\/catalogo$/);
    await cadastroLivro.cadastrar(livroB);
    await expect(page).toHaveURL(/\/catalogo$/);

    await listaLivros.irParaEditar(livroB.titulo);
    await cadastroLivro.preencher({ isbn: livroA.isbn });
    await cadastroLivro.salvar();

    await expect(page.getByRole('alert')).toHaveText('Já existe um livro com esse ISBN.');
    await expect(page).toHaveURL(/\/editar$/);

    await listaLivros.ir();
    await expect(listaLivros.celulasDoLivro(livroB.titulo)).toHaveText(valoresDaLinha(livroB));
  });

  test('deve permitir vários livros sem ISBN', async ({ page }) => {
    const semIsbn1 = { ...criarDadosLivro('-sem-isbn-1'), isbn: '' };
    const semIsbn2 = { ...criarDadosLivro('-sem-isbn-2'), isbn: '' };
    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);

    await cadastroLivro.cadastrar(semIsbn1);
    await expect(page).toHaveURL(/\/catalogo$/);
    await cadastroLivro.cadastrar(semIsbn2);
    await expect(page).toHaveURL(/\/catalogo$/);

    await expect(listaLivros.celulasDoLivro(semIsbn1.titulo)).toHaveText(valoresDaLinha(semIsbn1));
    await expect(listaLivros.celulasDoLivro(semIsbn2.titulo)).toHaveText(valoresDaLinha(semIsbn2));
  });
});

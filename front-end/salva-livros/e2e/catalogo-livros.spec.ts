import { expect, test } from '@playwright/test';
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

  test('deve excluir um livro', async ({ page }) => {
    const dados = criarDadosLivro();
    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);

    await cadastroLivro.cadastrar(dados);
    await expect(listaLivros.celulasDoLivro(dados.titulo)).toHaveText(valoresDaLinha(dados));

    await listaLivros.excluir(dados.titulo);

    await expect(listaLivros.linhaDoLivro(dados.titulo)).toHaveCount(0);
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

    const listaDoOutro = new ListaLivrosPage(paginaDoOutro);
    // Espera a listagem carregar antes de afirmar a ausência do livro.
    await expect(paginaDoOutro.getByRole('heading', { name: 'Meus livros' })).toBeVisible();
    await expect(paginaDoOutro.getByText('Carregando...')).toHaveCount(0);
    await expect(listaDoOutro.linhaDoLivro(livro.titulo)).toHaveCount(0);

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

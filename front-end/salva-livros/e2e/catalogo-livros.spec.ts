import { expect, test } from '@playwright/test';
import { criarDadosLivro } from './fixtures/livro-test-data';
import { CadastroLivroPage } from './pages/cadastro-livro.page';
import { ListaLivrosPage } from './pages/lista-livros.page';

test.describe('Catálogo de livros', () => {
  test('deve cadastrar um livro com sucesso', async ({ page }) => {
    const dados = criarDadosLivro();
    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);

    await cadastroLivro.cadastrar(dados);

    await expect(page).toHaveURL(/\/catalogo$/);
    await expect(listaLivros.linhaDoLivro(dados.titulo)).toBeVisible();

    await listaLivros.excluir(dados.titulo);
  });

  test('deve listar os livros cadastrados', async ({ page }) => {
    const dados = criarDadosLivro();
    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);

    await cadastroLivro.cadastrar(dados);

    const linha = listaLivros.linhaDoLivro(dados.titulo);
    await expect(linha).toContainText(dados.autor);
    await expect(linha).toContainText(dados.categoria);
    await expect(linha).toContainText(dados.editora);
    await expect(linha).toContainText(dados.isbn);

    await listaLivros.excluir(dados.titulo);
  });

  test('deve editar um livro existente', async ({ page }) => {
    const dados = criarDadosLivro();
    const dadosAtualizados = criarDadosLivro('-editado');
    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);

    await cadastroLivro.cadastrar(dados);
    await listaLivros.irParaEditar(dados.titulo);
    await cadastroLivro.preencher({ titulo: dadosAtualizados.titulo });
    await cadastroLivro.salvar();

    await expect(page).toHaveURL(/\/catalogo$/);
    await expect(listaLivros.linhaDoLivro(dadosAtualizados.titulo)).toBeVisible();
    await expect(listaLivros.linhaDoLivro(dados.titulo)).toHaveCount(0);

    await listaLivros.excluir(dadosAtualizados.titulo);
  });

  test('deve excluir um livro', async ({ page }) => {
    const dados = criarDadosLivro();
    const cadastroLivro = new CadastroLivroPage(page);
    const listaLivros = new ListaLivrosPage(page);

    await cadastroLivro.cadastrar(dados);
    await expect(listaLivros.linhaDoLivro(dados.titulo)).toBeVisible();

    await listaLivros.excluir(dados.titulo);

    await expect(listaLivros.linhaDoLivro(dados.titulo)).toHaveCount(0);
  });
});

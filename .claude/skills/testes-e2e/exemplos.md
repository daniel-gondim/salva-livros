# Exemplos para os testes E2E

Referências são aos testes reais de `front-end/salva-livros/e2e/catalogo-livros.spec.ts`; abra-os pelo nome do teste, porque os números de linha mudam.

## Molde de um teste novo
```ts
test('deve <comportamento observável>', async ({ page }) => {
  const dados = { ...criarDadosLivro('-sufixo'), isbn: '' };   // dados únicos; varie só o que importa
  const cadastroLivro = new CadastroLivroPage(page);
  const listaLivros = new ListaLivrosPage(page);

  await cadastroLivro.cadastrar(dados);                          // ação (page object, sem expect)
  await expect(page).toHaveURL(/\/catalogo$/);                   // espera a navegação
  await expect(listaLivros.celulasDoLivro(dados.titulo)).toHaveText(valoresDaLinha(dados)); // valores
});
```
O `describe` que precisa de login usa `test.beforeEach` com `new LoginPage(page).entrar(usuarioDeTeste())` seguido de `await expect(page).toHaveURL(/\/catalogo$/)`.

## Quais testes existentes imitar
- Valores e campo opcional vazio: "deve cadastrar um livro só com os campos obrigatórios".
- Edição que preserva os demais campos: "deve preservar os demais campos ao editar apenas o título".
- Erro mostrado na tela e ausência verificada na tela certa: "deve avisar que o ISBN já existe ao cadastrar um ISBN duplicado".
- Duas contas em dois contextos de navegador: "um usuário não deve ver os livros de outro" e "o mesmo ISBN deve poder existir em usuários diferentes".

## Quebrar para ver o teste ficar vermelho
Faça a mutação no código de produção, rode só o teste e restaure. **Restaure copiando o arquivo de volta, e não com `git checkout`**: se o arquivo tiver alterações suas ainda não commitadas, o `checkout` as descarta.

```bash
S=/tmp/<pasta-temporária>        # use o scratchpad da sessão
cp src/main/java/com/salvalivros/backend/service/LivroService.java $S/LivroService.bak
# 1) mutação, por exemplo trocar o 409 por propagar o erro (exige reiniciar o backend)
sed -i 's/throw new ResponseStatusException(HttpStatus.CONFLICT, "Já existe um livro com esse ISBN.");/throw e;/' \
  src/main/java/com/salvalivros/backend/service/LivroService.java
# 2) reinicie o backend e rode: npx playwright test -g "ISBN já existe"   -> deve FALHAR
# 3) restaure e confirme que o arquivo voltou ao que era
cp $S/LivroService.bak src/main/java/com/salvalivros/backend/service/LivroService.java
git diff --stat -- src/main/java/com/salvalivros/backend/service/LivroService.java
```
Mutações úteis por tipo de teste: mudar o texto de uma mensagem do frontend (teste de alerta), tirar o filtro por usuário em `LivroService` (isolamento: o teste do outro usuário deve falhar), remover a regra que converte ISBN em branco em `null` (vários livros sem ISBN). Se o teste continuar verde depois da quebra, ele não está testando o que diz.

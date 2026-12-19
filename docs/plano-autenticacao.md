# Plano: autenticação por login e senha, com uma lista de livros por usuário

## Decisões tomadas
- Modelo: livro ligado direto ao usuário.
- Mecanismo: Spring Security com sessão por cookie (não JWT).
- Cadastro fechado: as contas são criadas por um comando (`--criar-usuario`), então não existe `POST /auth/cadastro` e não há papel de administrador.
- Livros já cadastrados: apagados na migração (`docs/migracao-autenticacao.sql`).
- E2E: como as contas não podem ser criadas pela API, a suíte usa duas contas de teste informadas por variáveis de ambiente.

## Associar o livro ao usuário é má ideia?
- Não para este projeto. Cada usuário cataloga os livros dele, com os dados como ele digitou; ligar `Livro` direto a `Usuario` é o modelo mais simples que atende isso.
- Custo: o mesmo livro (mesmo ISBN) cadastrado por dois usuários vira duas linhas iguais no banco. Num catálogo pessoal isso é esperado, não é problema.
- Alternativa: separar a obra do exemplar. `Livro` vira um catálogo compartilhado (ISBN único no sistema) e uma nova tabela `ItemDaBiblioteca` liga usuário e livro.
  - Ganho: dados do livro digitados uma vez só; base para recursos futuros (empréstimo entre usuários, "quem mais tem este livro", busca por ISBN em serviço externo).
  - Custo: quem pode editar um livro compartilhado? Uma correção de um usuário muda a lista de todos. Mais tabelas, telas e testes, e o caso "livro sem ISBN" fica difícil de deduplicar.
- Recomendação: associar direto agora. Se um dia surgir a necessidade da alternativa, a migração é possível (agrupar livros pelo ISBN).

## Decisões para você confirmar
- Modelo: livro ligado direto ao usuário (recomendado) ou obra e exemplar separados.
- Mecanismo: sessão do Spring Security (cookie), não JWT. Mais simples, logout de verdade, e o Angular já trata o token CSRF.
- Cadastro: aberto (qualquer um cria conta) ou fechado (você cria as contas dos testadores).
- Livros já cadastrados: passam para o seu usuário ou são apagados.

## Backend
1. Adicionar `spring-boot-starter-security` (e `spring-security-test` nos testes).
2. Nova entidade `Usuario`: id, login único, senha como hash BCrypt, data de criação.
3. `Livro` ganha `usuario` (obrigatório); ISBN passa a ser único por usuário, não no sistema todo.
4. Endpoints: `POST /auth/cadastro`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/eu`.
5. Toda rota de `/livros` exige login; sem sessão responde `401`.
6. `LivroService` filtra pelo usuário logado; livro de outro usuário responde `404`.
7. Validação mínima: login obrigatório e sem repetição; senha com pelo menos 8 caracteres.
8. Migração: script SQL único (remover a regra antiga de ISBN, preencher `usuario_id`), documentado no README.

## Frontend
9. Telas de login e de criar conta, no visual atual.
10. Catálogo protegido: sem login, vai para a tela de login; resposta `401` também.
11. Cabeçalho com o usuário logado e o botão "Sair".

## Testes
12. Controller: `401` sem login; sucesso com usuário simulado.
13. Service: um usuário não vê, edita nem apaga livro de outro.
14. Repository: busca por usuário; ISBN único por usuário.
15. E2E: usuário de teste criado no início da suíte; teste de que um segundo usuário não vê os livros do primeiro; limpeza feita logada.

## Documentação
16. Atualizar `docs/casos-de-uso.md` (login hoje está "fora de escopo"), README e CLAUDE.md.

## Ordem de commits (cada um mostrado antes)
- Usuário e auth -> livros por usuário + migração -> telas -> e2e e documentação.

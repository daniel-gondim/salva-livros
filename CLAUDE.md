# CLAUDE.md

Este arquivo fornece orientação ao Claude Code (claude.ai/code) ao trabalhar com código neste repositório.

## Visão geral do projeto

Salva Livros é um sistema pessoal para catalogar livros. A raiz do repositório é o backend em Spring Boot; o frontend em Angular fica em `front-end/salva-livros/` (consome a API do backend pelo proxy de desenvolvimento `proxy.conf.json`, rotas `/livros` e `/auth`). O README.md (em português) é a fonte canônica de detalhes de instalação/uso; este arquivo foca no que é necessário para fazer alterações no código.

## Backend (raiz) — comandos

Requer JDK 17 e uma instância do PostgreSQL em execução. A senha do banco é lida da variável de ambiente `DB_PASSWORD` (nunca a coloque em `application.properties`); opcionalmente sobrescreva `DB_URL` / `DB_USERNAME`. O banco padrão da aplicação é o `salvalivros`; já os testes sempre usam o descartável `salvalivros_test`, ignorando `DB_URL` (veja "Convenções de teste").

```bash
# executa a aplicação (http://localhost:8080)
export DB_PASSWORD=...
./gradlew bootRun

# executa toda a suíte de testes — sempre no banco salvalivros_test (fixado pelo BancoDeTestesInitializer),
# que os testes de repository esvaziam (tabelas livro e usuario) antes de cada teste
./gradlew test

# executa uma única classe/método de teste
./gradlew test --tests "com.salvalivros.backend.service.LivroServiceTest"
./gradlew test --tests "com.salvalivros.backend.service.LivroServiceTest.nomeDoMetodo"

# gera o jar
./gradlew build
```

Não há linter configurado para o backend.

## Frontend (front-end/salva-livros/) — comandos

Projeto Angular CLI padrão (Angular 22, componentes standalone, SCSS, Vitest para testes). Execute os comandos a partir de `front-end/salva-livros/`.

```bash
npm start        # ng serve
npm run build    # ng build
npm run watch    # ng build --watch --configuration development
npm test         # ng test (vitest)
npm run test:e2e # Playwright; exige o backend no ar e duas contas de teste (E2E_LOGIN/E2E_SENHA e E2E_LOGIN_2/E2E_SENHA_2, veja o README)
```

## Arquitetura do backend

API CRUD de um único recurso, `Livro`, organizada nas camadas convencionais do Spring Boot em `src/main/java/com/salvalivros/backend/`:

- `controller/LivroController` — endpoints REST sob `/livros` (POST, GET, GET/{id}, PUT/{id}, DELETE/{id}); todos exigem login e repassam o login do usuário (`autenticacao.getName()`) ao service. Erros de validação viram `400` (via `@Valid` em `LivroRequest`); recursos inexistentes são lançados como `ResponseStatusException(HttpStatus.NOT_FOUND)` a partir da camada de serviço, não do controller.
- `controller/AuthController` — `POST /auth/login` e `GET /auth/eu`; o logout (`POST /auth/logout`) é do Spring Security. Login inexistente e senha errada dão o mesmo `401`.
- `security/SecurityConfig` — Spring Security com sessão por cookie e CSRF ligado (cookie `XSRF-TOKEN`, cabeçalho `X-XSRF-TOKEN`; o `CsrfCookieFilter` faz o cookie ir já na primeira resposta). Sem login, `401`. A parte web é condicional para o comando de criar usuário rodar sem servidor. Só `/livros/**` e `/auth/**` exigem login; o resto (arquivos do Angular) é público, para a tela carregar antes do login.
- `model/Usuario`, `repository/UsuarioRepository`, `service/UsuarioService`, `service/UsuarioDetailsService` — contas com senha em hash BCrypt. **O cadastro é fechado:** não há rota para criar conta; `config/CriarUsuarioRunner` cria pelo comando `--criar-usuario=<login>` (senha na variável `NOVA_SENHA`; veja o README).
- `config/SpaConfig` — devolve o `index.html` nas rotas do Angular (`/login`, `/catalogo/**`) para recarregar a página não dar 404; rota nova no `app.routes.ts` precisa entrar aqui.
- `dto/LivroRequest` — payload de entrada; `titulo`, `autor`, `categoria` são `@NotBlank` e obrigatórios tanto na criação quanto na atualização. `PUT` é uma substituição completa, então quem chama precisa reenviar os campos obrigatórios mesmo alterando apenas um deles.
- `dto/LivroResponse` — payload de saída, montado campo a campo em `LivroService` (sem biblioteca de mapeamento).
- `service/LivroService` — concentra toda a lógica de negócio; converte manualmente entre `LivroRequest`/`Livro`/`LivroResponse` e é o único lugar que lança `404`s. Todo método recebe o login do usuário e só enxerga os livros dele: o livro de outro usuário cai no mesmo `404` de livro inexistente. Violação de unicidade (SQLState 23505) ao salvar vira `409` "Já existe um livro com esse ISBN."; qualquer outro erro de integridade propaga.
- `repository/LivroRepository` — `JpaRepository<Livro, Long>` com `findByUsuarioLogin` e `findByIdAndUsuarioLogin`. Busca por título/autor/categoria ainda não está implementada no backend (a listagem do frontend filtra no navegador).
- `model/Livro` — entidade JPA, tabela `livro`, com `usuario` obrigatório; `editora` e ISBN são opcionais (em branco vira `null` nos dois); o ISBN, quando informado, é único por usuário (`usuario_id` + `isbn`), não no sistema todo, e vários nulos não contam como repetidos. `createdAt`/`updatedAt` são gerenciados pelo banco via `@CreationTimestamp`/`@UpdateTimestamp` do Hibernate.

Não existe uma classe de exception-handler/advice — o `ResponseStatusException` lançado pelo service é o mecanismo pelo qual os 404s chegam até a camada de controller.

A configuração fica em `src/main/resources/application.properties`; `spring.jpa.hibernate.ddl-auto=update` significa que o schema é migrado automaticamente a partir da entidade na inicialização (sem Flyway/Liquibase). Como o `update` não remove constraints antigas nem preenche colunas obrigatórias em tabelas com dados, bancos criados antes da autenticação precisam rodar `docs/migracao-autenticacao.sql` uma vez (ele apaga os livros), e os criados antes dos campos opcionais, `docs/migracao-isbn-opcional.sql` e `docs/migracao-editora-opcional.sql` (removem o NOT NULL de `isbn` e de `editora`).

## Convenções de teste

Existem três camadas de teste por funcionalidade, todas em `src/test/java/com/salvalivros/backend/`, espelhando a estrutura de pacotes principal:

- `controller/LivroControllerTest` e `controller/AuthControllerTest` — nível HTTP, verificam códigos de status, validação e segurança. Importam `SecurityConfig` e usam `@WithMockUser`; as escritas precisam de `.with(csrf())`.
- `service/LivroServiceTest` e `service/UsuarioServiceTest` — testes unitários da lógica de negócio.
- `repository/LivroRepositoryTest` e `repository/UsuarioRepositoryTest` — usam o banco PostgreSQL real configurado e **apagam todas as linhas de `livro` e `usuario` antes de cada teste**. O `BancoDeTestesInitializer` (registrado em `src/test/resources/META-INF/spring.factories`) fixa `spring.datasource.url` para `salvalivros_test` em todo teste que sobe o contexto, então a suíte nunca toca o banco real, nem com `DB_URL` definida, seja pelo Gradle ou pela IDE; o teste `deveUsarSempreOBancoDeTestes` falha se essa trava deixar de valer.

## Estrutura do frontend

Aplicação Angular com componentes standalone (sem NgModules). `app.routes.ts` define `/login` e as rotas do catálogo (`/catalogo`, `/catalogo/novo`, `/catalogo/:id/editar`), estas protegidas por `auth/auth.guard.ts`. `auth/nao-autorizado.interceptor.ts` leva ao login qualquer `401` fora de `/auth`, e `services/auth.service.ts` guarda o usuário logado num signal. `cadastro-livro/` é um componente de formulário usando `ReactiveFormsModule`, com campos espelhando `Livro`/`LivroRequest` do backend (titulo, autor, categoria, editora, isbn); salva e carrega livros pelo `LivroService`.

## Produção

O `Dockerfile` gera uma imagem única: compila o Angular (`npm run build`) e o copia para `src/main/resources/static` (ignorado pelo git) antes do `bootJar`, de modo que o Spring Boot serve tela e API na mesma porta. Ativa o perfil `prod` (`application-prod.properties`: cookie `Secure`, `show-sql` desligado, `PORT`). Rodando fora do Docker, `./gradlew build` **não** inclui o frontend.

## Diversos

- O `Jenkinsfile` na raiz do repositório builda com uma imagem Docker do Maven (`mvn --version`), mesmo o projeto usando Gradle — trate-o como um pipeline obsoleto/placeholder, não como reflexo do build real.
- `docs/` contém documentação de casos de uso, diagrama ER e diagrama de classes para contexto de design (`docs/casos-de-uso.md`, `docs/class-diagram-salvalivros.mermaid`).

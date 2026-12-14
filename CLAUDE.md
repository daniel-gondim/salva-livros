# CLAUDE.md

Este arquivo fornece orientação ao Claude Code (claude.ai/code) ao trabalhar com código neste repositório.

## Visão geral do projeto

Salva Livros é um sistema pessoal para catalogar livros. A raiz do repositório é o backend em Spring Boot; o frontend em Angular fica em `front-end/salva-livros/` (recém-criado, ainda não integrado ao backend — não existe nenhum client/serviço HTTP ainda). O README.md (em português) é a fonte canônica de detalhes de instalação/uso; este arquivo foca no que é necessário para fazer alterações no código.

## Backend (raiz) — comandos

Requer JDK 17 e uma instância do PostgreSQL em execução. A senha do banco é lida da variável de ambiente `DB_PASSWORD` (nunca a coloque em `application.properties`); opcionalmente sobrescreva `DB_URL` / `DB_USERNAME`.

```bash
# executa a aplicação (http://localhost:8080)
export DB_PASSWORD=...
./gradlew bootRun

# executa toda a suíte de testes — aponte DB_URL para um banco de testes descartável antes,
# já que os testes de repository apagam a tabela livro antes de cada teste
export DB_URL=jdbc:postgresql://localhost:5432/salvalivros_test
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
```

## Arquitetura do backend

API CRUD de um único recurso, `Livro`, organizada nas camadas convencionais do Spring Boot em `src/main/java/com/salvalivros/backend/`:

- `controller/LivroController` — endpoints REST sob `/livros` (POST, GET, GET/{id}, PUT/{id}, DELETE/{id}). Erros de validação viram `400` (via `@Valid` em `LivroRequest`); recursos inexistentes são lançados como `ResponseStatusException(HttpStatus.NOT_FOUND)` a partir da camada de serviço, não do controller.
- `dto/LivroRequest` — payload de entrada; `titulo`, `autor`, `categoria` são `@NotBlank` e obrigatórios tanto na criação quanto na atualização. `PUT` é uma substituição completa, então quem chama precisa reenviar os campos obrigatórios mesmo alterando apenas um deles.
- `dto/LivroResponse` — payload de saída, montado campo a campo em `LivroService` (sem biblioteca de mapeamento).
- `service/LivroService` — concentra toda a lógica de negócio; converte manualmente entre `LivroRequest`/`Livro`/`LivroResponse` e é o único lugar que lança `404`s.
- `repository/LivroRepository` — apenas `JpaRepository<Livro, Long>`, sem queries customizadas. Busca por título/autor/categoria ainda não está implementada.
- `model/Livro` — entidade JPA, tabela `livro`. `createdAt`/`updatedAt` são gerenciados pelo banco via `@CreationTimestamp`/`@UpdateTimestamp` do Hibernate.

Não existe uma classe de exception-handler/advice — o `ResponseStatusException` lançado pelo service é o mecanismo pelo qual os 404s chegam até a camada de controller.

A configuração fica em `src/main/resources/application.properties`; `spring.jpa.hibernate.ddl-auto=update` significa que o schema é migrado automaticamente a partir da entidade na inicialização (sem Flyway/Liquibase).

## Convenções de teste

Existem três camadas de teste por funcionalidade, todas em `src/test/java/com/salvalivros/backend/`, espelhando a estrutura de pacotes principal:

- `controller/LivroControllerTest` — nível HTTP, verifica códigos de status e comportamento de validação.
- `service/LivroServiceTest` — testes unitários da lógica de negócio.
- `repository/LivroRepositoryTest` — usa o banco PostgreSQL real configurado e **apaga todas as linhas de `livro` antes de cada teste**. Sempre aponte `DB_URL` para um banco descartável antes de rodar `./gradlew test`.

## Estrutura do frontend

Aplicação Angular com componentes standalone (sem NgModules). `app.routes.ts` atualmente não define nenhuma rota. `cadastro-livro/` é um componente de formulário usando `ReactiveFormsModule`, com campos espelhando `Livro`/`LivroRequest` do backend (titulo, autor, categoria, editora, isbn) — ainda não está conectado a nenhum serviço Angular nem à API do backend.

## Diversos

- O `Jenkinsfile` na raiz do repositório builda com uma imagem Docker do Maven (`mvn --version`), mesmo o projeto usando Gradle — trate-o como um pipeline obsoleto/placeholder, não como reflexo do build real.
- `docs/` contém documentação de casos de uso, diagrama ER e diagrama de classes para contexto de design (`docs/casos-de-uso.md`, `docs/class-diagram-salvalivros.mermaid`).

# Salva Livros

Sistema pessoal para catalogar e gerenciar uma biblioteca de livros.

## Sobre o Projeto

O **Salva Livros** é uma aplicação em desenvolvimento para organizar uma coleção de livros. Atualmente, o projeto oferece uma API REST para cadastrar, consultar, atualizar e excluir livros.

## O que você pode aprender

Este projeto apresenta conceitos como APIs REST, validação de dados, persistência com banco de dados e testes automatizados. Você também pode acompanhar como uma requisição passa pelas diferentes camadas da aplicação.

## Funcionalidades

- Cadastrar livros
- Listar os livros cadastrados
- Consultar um livro pelo ID
- Atualizar os dados de um livro
- Excluir um livro

A busca por título, autor ou categoria ainda não está disponível.

## Arquitetura e Tecnologias

- **Backend:** Java 17, Spring Boot 3.5.4, Spring Web, Spring Data JPA e Bean Validation
- **Banco de dados:** PostgreSQL
- **Build:** Gradle (via Gradle Wrapper)
- **Frontend:** Angular planejado; ainda não implementado

## API

| Método | Rota | Descrição | Respostas principais |
|---|---|---|---|
| `POST` | `/auth/login` | Entra com `login` e `senha` | `200 OK`, `400 Bad Request`, `401 Unauthorized` |
| `POST` | `/auth/logout` | Encerra a sessão | `200 OK` |
| `GET` | `/auth/eu` | Mostra o usuário logado | `200 OK`, `401 Unauthorized` |
| `POST` | `/livros` | Cadastra um livro | `201 Created`, `400 Bad Request`, `401 Unauthorized`, `409 Conflict` |
| `GET` | `/livros` | Lista os livros | `200 OK`, `401 Unauthorized` |
| `GET` | `/livros/{id}` | Consulta um livro pelo ID | `200 OK`, `401 Unauthorized`, `404 Not Found` |
| `PUT` | `/livros/{id}` | Atualiza os dados de um livro | `200 OK`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `409 Conflict` |
| `DELETE` | `/livros/{id}` | Exclui um livro | `200 OK`, `401 Unauthorized`, `404 Not Found` |

Todas as rotas de `/livros` exigem login (sessão por cookie) e trabalham só com os livros do usuário logado: o livro de outro usuário responde `404`. O mesmo ISBN pode existir em usuários diferentes, mas não duas vezes no mesmo usuário: repeti-lo no cadastro ou na edição responde `409 Conflict`. ISBN omitido ou em branco significa "sem ISBN" (guardado como nulo), e um usuário pode ter quantos livros sem ISBN quiser. Os pedidos que alteram dados (`POST`, `PUT`, `DELETE`) também precisam do token CSRF, enviado no cabeçalho `X-XSRF-TOKEN` com o valor do cookie `XSRF-TOKEN` (o frontend Angular faz isso sozinho).

Nos pedidos de criação e atualização, `titulo`, `autor` e `categoria` são obrigatórios. O `PUT` representa uma atualização completa e exige esses campos mesmo quando apenas outro dado foi alterado. `editora` e `isbn` são opcionais.

## Comece aqui

### Pré-requisitos

- Git
- JDK 17
- PostgreSQL em execução

Confira se o Git e o Java estão disponíveis no terminal com `git --version` e `java -version`.

### Clonar o projeto

No terminal, execute:

```bash
git clone https://github.com/daniel-gondim/salva-livros.git
cd salva-livros
```

### Preparar o banco de dados

Crie um banco PostgreSQL chamado `salvalivros`. Por exemplo, no `psql`:

```sql
CREATE DATABASE salvalivros;
```

A URL e o usuário têm valores locais padrão em `src/main/resources/application.properties`. A senha é lida da variável de ambiente `DB_PASSWORD`; não a escreva nesse arquivo nem a compartilhe no repositório.

Em um terminal Bash, você pode informar a senha sem digitá-la em um comando salvo no histórico:

```bash
read -s -p "Senha do PostgreSQL: " DB_PASSWORD
printf '\n'
export DB_PASSWORD
```

Essa variável vale apenas para o terminal atual. Se preferir iniciar a aplicação pelo IntelliJ IDEA, configure `DB_PASSWORD` nas variáveis de ambiente da configuração de execução. Se o seu banco usar outra URL ou usuário, configure também `DB_URL` ou `DB_USERNAME`.

### Executar a aplicação

Na raiz do projeto, execute:

```bash
./gradlew bootRun
```

A API ficará disponível em `http://localhost:8080`.

### Contas de usuário

O cadastro é fechado: não existe rota para criar conta nem tela de cadastro. Cada conta é criada por um comando, executado no terminal, na raiz do projeto. Esse comando não sobe o servidor; ele só grava a conta no banco e termina.

Antes, confira que a variável `DB_PASSWORD` (a senha do PostgreSQL, veja [Preparar o banco de dados](#preparar-o-banco-de-dados)) está definida no terminal. Para criar a conta, siga os três passos:

1. **Digite a senha da nova conta quando o terminal pedir.** A senha da conta é a que a pessoa usará para entrar no sistema, e não a do banco. Ela precisa ter de 8 a 72 bytes e não aparece na tela enquanto você digita:

   ```bash
   read -s -p "Senha da nova conta: " NOVA_SENHA
   export NOVA_SENHA
   ```

   O terminal fica esperando: digite a senha e pressione Enter. Ela fica guardada na variável `NOVA_SENHA` só neste terminal, por isso não aparece na linha de comando nem no histórico.

2. **Crie a conta**, trocando `maria` pelo login desejado (a parte `--criar-usuario=maria`):

   ```bash
   ./gradlew bootRun --args="--criar-usuario=maria --spring.main.web-application-type=none"
   ```

   Se deu certo, a saída termina com `Usuário "maria" criado.`

3. **Apague a senha do terminal**:

   ```bash
   unset NOVA_SENHA
   ```

Para criar outra conta, repita os três passos com outro login. O comando recusa login repetido ou em branco e senha fora do tamanho permitido, e diz o motivo. Por padrão a conta é gravada no banco `salvalivros`; para outro banco, defina `DB_URL` antes.

### Migrações de bancos antigos

O `ddl-auto=update` cria o schema de um banco novo, mas não remove constraints nem relaxa colunas de um banco que já existia. Bancos novos não precisam de nenhum dos scripts abaixo; os antigos precisam, na ordem, com o backend parado.

**Se o banco já existia antes da autenticação**, rode uma vez, com o backend parado, o script [`docs/migracao-autenticacao.sql`](docs/migracao-autenticacao.sql). Ele **apaga todos os livros** (cada livro passa a exigir um dono) e remove a antiga regra de ISBN único no sistema todo.

**Se o banco existia antes do ISBN opcional**, rode também, uma vez e com o backend parado, [`docs/migracao-isbn-opcional.sql`](docs/migracao-isbn-opcional.sql): ele torna a coluna `isbn` opcional e converte os ISBNs vazios em nulos. Esse não apaga nada.

**Se o banco existia antes da editora opcional**, faça o mesmo com [`docs/migracao-editora-opcional.sql`](docs/migracao-editora-opcional.sql) (torna a coluna `editora` opcional e converte as vazias em nulas). Sem ela, cadastrar um livro sem editora dá erro `500`. Bancos novos não precisam de nenhuma das migrações.

## Produção (Docker)

O `Dockerfile` da raiz gera **uma imagem só**: o Angular compilado vai dentro do jar do Spring Boot, que serve a tela e a API na mesma porta (sem proxy e sem CORS). Para testar localmente:

```bash
docker build -t salva-livros .
docker run --rm -p 8080:8080 \
  -e DB_URL=jdbc:postgresql://HOST:5432/BANCO \
  -e DB_USERNAME=USUARIO \
  -e DB_PASSWORD \
  salva-livros
```

(`-e DB_PASSWORD`, sem valor, repassa a variável do seu terminal e evita deixar a senha na linha de comando.) A imagem ativa o perfil `prod` ([`application-prod.properties`](src/main/resources/application-prod.properties)): cookie de sessão `Secure`, log de SQL desligado e porta lida de `PORT`. Esse perfil espera HTTPS na frente da aplicação, que é o que as hospedagens (Render, Fly.io) fornecem; sem HTTPS, o navegador não guarda o cookie de login.

Pontos de atenção:
- As tabelas são criadas na primeira subida por `ddl-auto=update`. Bancos com dados antigos precisam das migrações em `docs/`.
- As contas são criadas pelo comando `--criar-usuario` (veja [Contas de usuário](#contas-de-usuário)), apontando `DB_URL` para o banco de produção.
- Ao criar uma rota nova no Angular (`app.routes.ts`), registre-a também em `config/SpaConfig`; senão, recarregar a página nela dá `404`.

### Hospedagem própria (VM com Docker Compose)

Para uma máquina sua (uma VPS, ou a gratuita da Oracle Cloud), a pasta [`deploy/`](deploy) sobe tudo junto: Postgres, a aplicação e o [Caddy](https://caddyserver.com), que obtém e renova o certificado HTTPS sozinho. Só o Caddy fica exposto na internet (portas 80 e 443); o banco não tem porta publicada.

1. Aponte um domínio (registro `A`) para o IP da máquina e libere as portas 80 e 443 no firewall dela (na Oracle, também na lista de segurança da rede).
2. Instale o Docker com o plugin Compose e clone o projeto na máquina.
3. Crie o arquivo de configuração e preencha `DOMINIO` e `DB_PASSWORD` (o `.env` não vai para o git):
   ```bash
   cd deploy
   cp .env.example .env
   nano .env
   ```
4. Suba tudo (a primeira vez compila a imagem e demora alguns minutos):
   ```bash
   docker compose up -d --build
   ```
5. Crie a sua conta (a senha é digitada no terminal, como em [Contas de usuário](#contas-de-usuário)):
   ```bash
   read -s -p "Senha da nova conta: " NOVA_SENHA; export NOVA_SENHA
   docker compose run --rm -e NOVA_SENHA app --criar-usuario=maria --spring.main.web-application-type=none
   unset NOVA_SENHA
   ```

Rotina:
- **Atualizar** para uma versão nova: `git pull` e `docker compose up -d --build`, dentro de `deploy/`.
- **Backup** do banco (rode todo dia, por exemplo no `cron`, e **copie o arquivo para fora da máquina**, senão perder a máquina é perder tudo):
  ```bash
  docker compose exec -T db pg_dump -U salvalivros salvalivros | gzip > backup-$(date +%F).sql.gz
  ```
- **Restaurar** um backup: `gunzip -c backup-AAAA-MM-DD.sql.gz | docker compose exec -T db psql -U salvalivros salvalivros`, com o banco vazio.
- Para testar na sua máquina, use `DOMINIO=localhost` no `.env` e abra `https://localhost` (o navegador avisará do certificado local).

## Experimentar a API

Com a aplicação em execução e uma conta criada, entre guardando os cookies em um arquivo. A primeira chamada devolve o cookie `XSRF-TOKEN`, que o `POST` seguinte envia no cabeçalho:

```bash
curl -s -c cookies.txt -o /dev/null http://localhost:8080/auth/eu
curl -i -b cookies.txt -c cookies.txt -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -H "X-XSRF-TOKEN: $(awk '$6=="XSRF-TOKEN"{print $7}' cookies.txt)" \
  -d '{"login":"maria","senha":"a-senha-da-conta"}'
```

Depois do login, cadastre um livro (os comandos abaixo usam `-b cookies.txt` e, nos que escrevem, o token):

```bash
curl -i -b cookies.txt -X POST http://localhost:8080/livros \
  -H "Content-Type: application/json" \
  -H "X-XSRF-TOKEN: $(awk '$6=="XSRF-TOKEN"{print $7}' cookies.txt)" \
  -d '{"titulo":"Dom Casmurro","autor":"Machado de Assis","categoria":"Romance","editora":"Editora Exemplo","isbn":"9780000000000"}'
```

Uma criação bem-sucedida retorna `201 Created` e os dados do livro, incluindo o ID atribuído pela aplicação. Para listar os livros cadastrados:

```bash
curl -i -b cookies.txt http://localhost:8080/livros
```

Para consultar um livro específico, substitua `1` pelo ID retornado no cadastro:

```bash
curl -i -b cookies.txt http://localhost:8080/livros/1
```

Nos pedidos de criação e atualização, `titulo`, `autor` e `categoria` são obrigatórios. `editora` e `isbn` são opcionais. O `PUT` atualiza o recurso por completo, então envie todos os campos obrigatórios mesmo quando alterar apenas um deles.

## Por onde começar a ler o código

Uma requisição percorre estas partes:

1. `LivroController` recebe a requisição HTTP e encaminha a operação.
2. `LivroRequest` representa os dados enviados e valida os campos obrigatórios.
3. `LivroService` executa a lógica da operação e prepara a resposta.
4. `LivroRepository` acessa os dados no PostgreSQL.
5. `Livro` representa o livro armazenado no banco; `LivroResponse` representa os dados devolvidos pela API.

Essas classes estão em `src/main/java/com/salvalivros/backend/`, nas pastas `controller`, `dto`, `service`, `repository` e `model`.

## Testes

Os testes de repository apagam os livros e usuários das tabelas antes de cada teste. Por isso a suíte **sempre usa o banco `salvalivros_test`**: um inicializador só dos testes (`BancoDeTestesInitializer`) fixa essa URL, no Gradle e na IDE, mesmo que `DB_URL` esteja definida no seu terminal. Crie esse banco uma vez:

```sql
CREATE DATABASE salvalivros_test;
```

Os testes de controller verificam respostas HTTP e validações; os de service verificam a lógica da aplicação; e os de repository verificam o acesso ao banco. No terminal Bash em que definiu `DB_PASSWORD`, execute a suíte (não é preciso definir `DB_URL`):

```bash
./gradlew test
```

Não execute os testes apontando para um banco com dados que deseja preservar.

### Testes e2e (Playwright)

A suíte em `front-end/salva-livros/e2e/` usa o backend em execução em `localhost:8080` e, como o cadastro é fechado, precisa de **duas contas de teste já criadas** (a segunda serve para verificar que um usuário não vê os livros do outro). Crie-as com o comando da seção [Contas de usuário](#contas-de-usuário) e informe as credenciais por variáveis de ambiente:

```bash
export E2E_LOGIN=teste1 E2E_SENHA=...
export E2E_LOGIN_2=teste2 E2E_SENHA_2=...
cd front-end/salva-livros && npm run test:e2e
```

Ao fim da execução, a suíte apaga dessas contas os livros que criou (os de ISBN com prefixo `isbn-e2e-` ou de título começado por `Livro E2E `). Se o backend não estiver em `http://localhost:8080`, informe o endereço em `E2E_API_URL` para essa limpeza. Use contas só para testes e, de preferência, um backend apontando para um banco de teste.

## Problemas comuns

- **Não foi possível conectar ao banco:** confirme que o PostgreSQL está em execução, que o banco `salvalivros` existe e que `DB_URL` e `DB_USERNAME` correspondem ao seu ambiente.
- **Falha de autenticação no PostgreSQL:** confira a senha fornecida em `DB_PASSWORD`.
- **A aplicação reclama que `DB_PASSWORD` não está definida:** configure essa variável no terminal atual ou na configuração de execução da IDE.
- **A porta 8080 já está em uso:** encerre a outra aplicação que usa essa porta ou configure uma porta diferente.
- **A API retorna `400 Bad Request`:** confira se `titulo`, `autor` e `categoria` foram enviados e não estão em branco.
- **A API retorna `404 Not Found`:** confira se o ID informado corresponde a um livro cadastrado.

## Estrutura do Projeto

```
├── docs/                   # Documentação do projeto
├── src/main/java/          # Código da aplicação
├── src/main/resources/     # Configurações
├── src/test/java/          # Testes
├── README.md
└── build.gradle
```

## Documentação

- [Casos de uso](docs/casos-de-uso.md)
- [Diagrama de casos de uso](docs/diagrama_caso_de_uso_salva_livros.png)
- [Modelo entidade-relacionamento](docs/MVPmodelo-er-salvalivros.jpg)
- [Diagrama de classes](docs/class-diagram-salvalivros.mermaid)

## Status do Projeto

🔨 **Em desenvolvimento**

### Concluído

- [x] Estrutura e configuração do backend Spring Boot
- [x] Entidade, repositório e camada de serviço para livros
- [x] API REST para criação, consulta, atualização e exclusão
- [x] Validação dos campos obrigatórios
- [x] Testes de controller, service e repository
- [x] Autenticação por login e senha (sessão com cookie), com a lista de livros de cada usuário e cadastro de contas fechado

### Planejado

- [ ] Frontend em Angular
- [ ] Deploy da aplicação

## Contribuição

Este é um projeto pessoal, mas sugestões e feedback são bem-vindos.

## Licença

Este projeto é de uso pessoal.

---

Desenvolvido por Daniel Gondim de Castro Rocha
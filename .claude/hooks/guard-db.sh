#!/usr/bin/env bash
# Hook PreToolUse (Bash): impede que o Claude rode a suíte de testes contra um banco
# que não seja descartável. Os testes de repository apagam a tabela `livro` antes de
# cada teste, então DB_URL precisa apontar para um banco cujo nome termina em _test.
#
# Código de saída 2 = bloqueia o comando e devolve a mensagem (stderr) ao Claude.

cmd=$(jq -r '.tool_input.command // empty')

# 1. Só interessa um comando Gradle que executa testes.
#    `build` e `check` também rodam a suíte, não só `test`.
gradle_re='gradlew?([^;&|]*[[:space:]])(test|check|build)([[:space:]]|$)'
[[ "$cmd" =~ $gradle_re ]] || exit 0

# 2. `./gradlew build -x test` pula os testes: liberado.
skip_re='-x[[:space:]]+test([[:space:]]|$)'
[[ "$cmd" =~ $skip_re ]] && exit 0

# 3. DB_URL de teste definido no próprio comando (ex.: DB_URL=...salvalivros_test ./gradlew test).
inline_re='DB_URL=[^[:space:]]*_test([[:space:]"'"'"']|$)'
[[ "$cmd" =~ $inline_re ]] && exit 0

# 4. ...ou no ambiente em que o Claude Code foi iniciado.
[[ "${DB_URL:-}" == *_test ]] && exit 0

cat >&2 <<MSG
Bloqueado pelo hook guard-db: este comando executa os testes, que APAGAM a tabela livro,
mas DB_URL não aponta para um banco de teste (nome terminado em _test).
DB_URL atual: ${DB_URL:-<não definido, usaria o banco padrão de application.properties>}
Rode novamente com: DB_URL=jdbc:postgresql://localhost:5432/salvalivros_test ./gradlew test
MSG
exit 2
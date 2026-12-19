-- Migração para a versão com autenticação. Rode UMA vez, no banco que já existia
-- (ex.: salvalivros), com o backend PARADO e antes de subir a nova versão:
--
--   psql -h localhost -U postgres -d salvalivros -f docs/migracao-autenticacao.sql
--
-- Bancos novos (como o salvalivros_test) não precisam disto: o Hibernate cria o schema já correto.

-- Decisão tomada: os livros existentes são descartados. Todo livro passa a exigir um dono
-- (coluna usuario_id NOT NULL), e o Hibernate não consegue adicionar essa coluna a uma tabela
-- que já tem linhas.
DELETE FROM livro;

-- O ISBN deixa de ser único no sistema todo e passa a ser único por usuário. O Hibernate
-- cria a regra nova sozinha, mas não remove a antiga (nome gerado pelo próprio Hibernate).
ALTER TABLE livro DROP CONSTRAINT IF EXISTS ukk8si93wtslp275pv65gity1gg;

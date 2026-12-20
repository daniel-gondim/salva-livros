-- Migração para a editora opcional. Rode UMA vez no banco que já existia (ex.: salvalivros),
-- com o backend PARADO e antes de subir a nova versão:
--
--   psql -h localhost -U postgres -d salvalivros -f docs/migracao-editora-opcional.sql
--
-- Bancos novos não precisam disto: o Hibernate cria o schema já correto. O `ddl-auto=update`
-- não consegue remover um NOT NULL de uma coluna que já existe, por isso o passo manual.

ALTER TABLE livro ALTER COLUMN editora DROP NOT NULL;

-- "Sem editora" passa a ser null; antes o formulário gravava "" para quem não informava.
UPDATE livro SET editora = NULL WHERE editora = '';

-- Migração para o ISBN opcional. Rode UMA vez no banco que já existia (ex.: salvalivros),
-- com o backend PARADO e antes de subir a nova versão:
--
--   psql -h localhost -U postgres -d salvalivros -f docs/migracao-isbn-opcional.sql
--
-- Bancos novos não precisam disto: o Hibernate cria o schema já correto. O `ddl-auto=update`
-- não consegue remover um NOT NULL de uma coluna que já existe, por isso o passo manual.

-- Antes, a coluna isbn era obrigatória e o formulário gravava "" para quem não informava.
ALTER TABLE livro ALTER COLUMN isbn DROP NOT NULL;

-- "Sem ISBN" passa a ser null (vários nulos não contam como repetidos na regra de unicidade).
UPDATE livro SET isbn = NULL WHERE isbn = '';

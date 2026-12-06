-- Migración 003 · Elimina la tabla de ejemplo tasks tras completar la migración
-- del producto a Screaming Architecture (historia H2.1).

DROP TABLE IF EXISTS tasks;

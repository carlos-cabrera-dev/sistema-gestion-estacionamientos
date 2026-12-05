-- Los roles se almacenan separados por coma para permitir que una cuenta combine
-- funciones, por ejemplo OPERADOR,CAJERO, sin perder compatibilidad con el esquema literal.
BEGIN;
ALTER TABLE usuario ADD CONSTRAINT ck_usuario_roles CHECK (rol ~ '^(ADMINISTRADOR|OPERADOR|CAJERO|SUPERVISOR|GERENCIA)(,(ADMINISTRADOR|OPERADOR|CAJERO|SUPERVISOR|GERENCIA))*$');
COMMIT;

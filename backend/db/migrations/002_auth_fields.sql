-- SCRUM-35: campos necesarios para autenticación, alineados con el UML.
BEGIN;
ALTER TABLE usuario ADD COLUMN IF NOT EXISTS username VARCHAR(50);
ALTER TABLE usuario ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
CREATE UNIQUE INDEX IF NOT EXISTS uq_usuario_username ON usuario(username) WHERE username IS NOT NULL;
COMMIT;

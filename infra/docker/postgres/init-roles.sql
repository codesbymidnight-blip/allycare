-- AP Care — Local Dev PostgreSQL Role Bootstrap (SYNTHETIC ONLY)
-- Separates migration DDL owner (`ally_migrator`) from least-privilege
-- runtime application role (`ally_app_rw`, strictly NOBYPASSRLS).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ally_migrator') THEN
    CREATE ROLE ally_migrator WITH LOGIN PASSWORD 'synthetic_migrator_pw_change_me' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ally_app_rw') THEN
    CREATE ROLE ally_app_rw WITH LOGIN PASSWORD 'synthetic_app_pw_change_me' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END
$$;

GRANT CREATE, USAGE ON SCHEMA public TO ally_migrator;
GRANT USAGE ON SCHEMA public TO ally_app_rw;
ALTER DEFAULT PRIVILEGES FOR ROLE ally_migrator IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC;

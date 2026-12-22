-- AP Care — Local Dev / CI PostgreSQL Role Bootstrap (SYNTHETIC ONLY)
-- Four strictly separated least-privilege roles (ALL NOBYPASSRLS, NOSUPERUSER):
--   ally_migrator : DDL schema owner ONLY (never used by runtime services)
--   ally_app_rw   : Ordinary runtime API role (tenant-scoped operations)
--   ally_auth_svc : Narrow authentication/session lookup & update role
--   ally_worker   : Background outbox relay & session expiry worker role
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ally_migrator') THEN
    CREATE ROLE ally_migrator WITH LOGIN PASSWORD 'synthetic_migrator_pw_change_me' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ally_app_rw') THEN
    CREATE ROLE ally_app_rw WITH LOGIN PASSWORD 'synthetic_app_pw_change_me' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ally_auth_svc') THEN
    CREATE ROLE ally_auth_svc WITH LOGIN PASSWORD 'synthetic_auth_pw_change_me' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ally_worker') THEN
    CREATE ROLE ally_worker WITH LOGIN PASSWORD 'synthetic_worker_pw_change_me' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END
$$;

GRANT CREATE, USAGE ON SCHEMA public TO ally_migrator;
GRANT USAGE ON SCHEMA public TO ally_app_rw, ally_auth_svc, ally_worker;
ALTER DEFAULT PRIVILEGES FOR ROLE ally_migrator IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC;

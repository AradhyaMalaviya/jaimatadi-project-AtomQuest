-- The caller must own the schema and tables or be a database administrator.
CREATE FUNCTION atomquest_grant_runtime_access(app_schema name, app_role name) RETURNS void
LANGUAGE plpgsql
SET search_path TO pg_catalog
AS $$
DECLARE
    table_name name;
    privileges text;
    qualified_table text;
    can_login boolean;
BEGIN
    SELECT rolcanlogin AND NOT rolsuper AND NOT rolcreaterole AND NOT rolcreatedb AND NOT rolreplication AND NOT rolbypassrls
      INTO can_login FROM pg_roles WHERE rolname = app_role;
    IF can_login IS DISTINCT FROM true THEN
        RAISE EXCEPTION 'The runtime role must be a dedicated non-administrative login';
    END IF;
    IF pg_has_role(app_role, current_user, 'MEMBER') THEN
        RAISE EXCEPTION 'The runtime role must be separate from the role applying these grants';
    END IF;
    EXECUTE format('GRANT USAGE ON SCHEMA %I TO %I', app_schema, app_role);
    EXECUTE format('REVOKE CREATE ON SCHEMA %I FROM %I', app_schema, app_role);
    IF has_schema_privilege(app_role, app_schema::text, 'CREATE') THEN
        RAISE EXCEPTION 'Remove inherited CREATE permission on the application schema from the runtime role';
    END IF;

    FOR table_name, privileges IN
        SELECT * FROM (VALUES
            ('User', 'SELECT'),
            ('AuthSession', 'SELECT, INSERT, DELETE'),
            ('GoalSheet', 'SELECT, INSERT, UPDATE'),
            ('Goal', 'SELECT, INSERT, UPDATE, DELETE'),
            ('CheckIn', 'SELECT, INSERT, UPDATE, DELETE'),
            ('Achievement', 'SELECT, INSERT, UPDATE'),
            ('PerformanceCycle', 'SELECT, INSERT, UPDATE'),
            ('CheckInWindow', 'SELECT, INSERT, DELETE'),
            ('GoalTemplate', 'SELECT, INSERT, UPDATE, DELETE'),
            ('AuditEvent', 'SELECT, INSERT'),
            ('GoalSheetRevision', 'SELECT, INSERT'),
            ('ScheduledReport', 'SELECT, INSERT, DELETE'),
            ('_prisma_migrations', '')
        ) AS access_list(table_name, privileges)
    LOOP
        qualified_table := format('%I.%I', app_schema, table_name);
        EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE %s FROM %I', qualified_table, app_role);
        IF privileges <> '' THEN
            EXECUTE format('GRANT %s ON TABLE %s TO %I', privileges, qualified_table, app_role);
        END IF;
        IF (table_name IN ('User', 'AuditEvent', 'GoalSheetRevision', '_prisma_migrations')
            AND has_table_privilege(app_role, qualified_table, 'UPDATE, DELETE, TRUNCATE, TRIGGER'))
            OR (table_name IN ('User', '_prisma_migrations')
            AND has_table_privilege(app_role, qualified_table, 'INSERT')) THEN
            RAISE EXCEPTION 'Remove inherited write permissions on % from the runtime role', qualified_table;
        END IF;
    END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION atomquest_grant_runtime_access(name, name) FROM PUBLIC;

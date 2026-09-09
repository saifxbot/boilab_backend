\set ON_ERROR_STOP on
\pset pager off

BEGIN;

DO $$
DECLARE
    v_user_id uuid;
    v_staff_id uuid;
    v_role_id uuid;
    v_assignment_id uuid;

    v_sqlstate text;
    v_constraint text;

    v_user_status app_database.user_status;
    v_staff_status varchar;
    v_revoked_at timestamptz;
    v_role_active boolean;
BEGIN
    ------------------------------------------------------------
    -- FIXTURE: one valid ACTIVE SUPER_ADMIN chain
    ------------------------------------------------------------

    INSERT INTO app_database.users (
        display_name
    )
    VALUES (
        '__super_admin_behavior_regression__'
    )
    RETURNING id INTO v_user_id;

    INSERT INTO app_database.staff_profiles (
        user_id
    )
    VALUES (
        v_user_id
    )
    RETURNING id INTO v_staff_id;

    INSERT INTO app_database.roles (
        "key",
        name
    )
    VALUES (
        'SUPER_ADMIN',
        '__Super Admin Behavior Regression__'
    )
    RETURNING id INTO v_role_id;

    INSERT INTO app_database.role_assignments (
        staff_profile_id,
        role_id
    )
    VALUES (
        v_staff_id,
        v_role_id
    )
    RETURNING id INTO v_assignment_id;

    RAISE NOTICE 'PASS baseline ACTIVE SUPER_ADMIN fixture created';

    ------------------------------------------------------------
    -- TEST 1: users
    ------------------------------------------------------------

    BEGIN
        UPDATE app_database.users
        SET status = 'DISABLED'
        WHERE id = v_user_id;

        SET CONSTRAINTS ALL IMMEDIATE;

        RAISE EXCEPTION
            'TEST FAILED: last SUPER_ADMIN user could be disabled';

    EXCEPTION
        WHEN check_violation THEN
            GET STACKED DIAGNOSTICS
                v_sqlstate = RETURNED_SQLSTATE,
                v_constraint = CONSTRAINT_NAME;

            IF v_sqlstate <> '23514'
               OR v_constraint <> 'active_super_admin_invariant'
            THEN
                RAISE;
            END IF;

            RAISE NOTICE
                'PASS users guard rejected mutation: SQLSTATE %, constraint %',
                v_sqlstate,
                v_constraint;
    END;

    SET CONSTRAINTS ALL DEFERRED;

    SELECT status
    INTO v_user_status
    FROM app_database.users
    WHERE id = v_user_id;

    IF v_user_status <> 'ACTIVE' THEN
        RAISE EXCEPTION
            'TEST FAILED: users state was not restored';
    END IF;

    RAISE NOTICE 'PASS users state unchanged';

    ------------------------------------------------------------
    -- TEST 2: staff_profiles
    ------------------------------------------------------------

    BEGIN
        UPDATE app_database.staff_profiles
        SET status = 'DISABLED'
        WHERE id = v_staff_id;

        SET CONSTRAINTS ALL IMMEDIATE;

        RAISE EXCEPTION
            'TEST FAILED: last SUPER_ADMIN staff profile could be disabled';

    EXCEPTION
        WHEN check_violation THEN
            GET STACKED DIAGNOSTICS
                v_sqlstate = RETURNED_SQLSTATE,
                v_constraint = CONSTRAINT_NAME;

            IF v_sqlstate <> '23514'
               OR v_constraint <> 'active_super_admin_invariant'
            THEN
                RAISE;
            END IF;

            RAISE NOTICE
                'PASS staff_profiles guard rejected mutation: SQLSTATE %, constraint %',
                v_sqlstate,
                v_constraint;
    END;

    SET CONSTRAINTS ALL DEFERRED;

    SELECT status
    INTO v_staff_status
    FROM app_database.staff_profiles
    WHERE id = v_staff_id;

    IF v_staff_status <> 'ACTIVE' THEN
        RAISE EXCEPTION
            'TEST FAILED: staff_profiles state was not restored';
    END IF;

    RAISE NOTICE 'PASS staff_profiles state unchanged';

    ------------------------------------------------------------
    -- TEST 3: role_assignments
    ------------------------------------------------------------

    BEGIN
        UPDATE app_database.role_assignments
        SET revoked_at = CURRENT_TIMESTAMP
        WHERE id = v_assignment_id;

        SET CONSTRAINTS ALL IMMEDIATE;

        RAISE EXCEPTION
            'TEST FAILED: last SUPER_ADMIN assignment could be revoked';

    EXCEPTION
        WHEN check_violation THEN
            GET STACKED DIAGNOSTICS
                v_sqlstate = RETURNED_SQLSTATE,
                v_constraint = CONSTRAINT_NAME;

            IF v_sqlstate <> '23514'
               OR v_constraint <> 'active_super_admin_invariant'
            THEN
                RAISE;
            END IF;

            RAISE NOTICE
                'PASS role_assignments guard rejected mutation: SQLSTATE %, constraint %',
                v_sqlstate,
                v_constraint;
    END;

    SET CONSTRAINTS ALL DEFERRED;

    SELECT revoked_at
    INTO v_revoked_at
    FROM app_database.role_assignments
    WHERE id = v_assignment_id;

    IF v_revoked_at IS NOT NULL THEN
        RAISE EXCEPTION
            'TEST FAILED: role_assignments state was not restored';
    END IF;

    RAISE NOTICE 'PASS role_assignments state unchanged';

    ------------------------------------------------------------
    -- TEST 4: roles
    ------------------------------------------------------------

    BEGIN
        UPDATE app_database.roles
        SET is_active = false
        WHERE id = v_role_id;

        SET CONSTRAINTS ALL IMMEDIATE;

        RAISE EXCEPTION
            'TEST FAILED: last SUPER_ADMIN role could be deactivated';

    EXCEPTION
        WHEN check_violation THEN
            GET STACKED DIAGNOSTICS
                v_sqlstate = RETURNED_SQLSTATE,
                v_constraint = CONSTRAINT_NAME;

            IF v_sqlstate <> '23514'
               OR v_constraint <> 'active_super_admin_invariant'
            THEN
                RAISE;
            END IF;

            RAISE NOTICE
                'PASS roles guard rejected mutation: SQLSTATE %, constraint %',
                v_sqlstate,
                v_constraint;
    END;

    SET CONSTRAINTS ALL DEFERRED;

    SELECT is_active
    INTO v_role_active
    FROM app_database.roles
    WHERE id = v_role_id;

    IF v_role_active IS DISTINCT FROM true THEN
        RAISE EXCEPTION
            'TEST FAILED: roles state was not restored';
    END IF;

    RAISE NOTICE 'PASS roles state unchanged';

    ------------------------------------------------------------
    -- FINAL
    ------------------------------------------------------------

    RAISE NOTICE
        '============================================================';

    RAISE NOTICE
        'BOILAB_SUPER_ADMIN_BEHAVIORAL_ASSERTIONS_PASS';

    RAISE NOTICE
        '============================================================';
END
$$;

ROLLBACK;

DO $$
DECLARE
    v_count integer;
BEGIN
    SELECT count(*)
    INTO v_count
    FROM app_database.users
    WHERE display_name = '__super_admin_behavior_regression__';

    IF v_count <> 0 THEN
        RAISE EXCEPTION
            'TEST FAILED: % permanent regression fixture row(s) remain',
            v_count;
    END IF;

    RAISE NOTICE 'PASS fixture cleanup: permanent test rows = 0';
END
$$;
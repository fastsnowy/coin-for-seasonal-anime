import ael
import ael.impl
import ael.ref
import packs.security as security

vote_server_actions = ael.Interface("vote_server_actions") {
    title = "Vote mutation Server Actions"
    statement = "Next.js Server Action boundary accepting untrusted browser vote creation and group deletion requests."
    mechanism = "api"
    preserves = [ref.invariant("vote_payload_bounds"), ref.invariant("vote_owner_isolation_and_column_grants")]
}

security.Label(ref.interface("vote_server_actions")) {
    integrity = "untrusted"
    confidentiality = "internal"
}

public_vote_views = ael.Interface("public_vote_views") {
    title = "Public read-only vote views"
    statement = "PostgreSQL security_barrier views (public_coins_*, coin_value_view_*) exposing non-deleted vote rows without PII."
    mechanism = "api"
    preserves = [ref.invariant("vote_owner_isolation_and_column_grants")]
}

coins_ledger = ael.State(ref.component("voting"), "coins_ledger") {
    title = "Supabase coins ledger tables"
    statement = "PostgreSQL coins_prod and coins_dev tables protected by RLS, column-level GRANTs, and check_vote_group trigger."
    form = "store"
    persistence = "replicated"
    access = "owner_only"
    concurrency = "mvcc"
    consistency = "snapshot"
    preserves = [
        ref.invariant("vote_owner_isolation_and_column_grants"),
        ref.invariant("vote_group_integrity_and_locking"),
        ref.invariant("migrations_bootstrap_and_preserve_data"),
    ]
}

security.Label(ref.component("voting").state("coins_ledger")) {
    integrity = "validated"
    confidentiality = "internal"
}

create_vote = ael.Operation(ref.component("voting"), "create_vote") {
    title = "Save the seasonal vote"
    statement = "Validates vote input with Zod, requires the Supabase user session prepared by the browser, and creates or replaces the caller's single vote for the season through save_vote_*."
    interface = ref.interface("vote_server_actions")
    writes = [ref.component("voting").state("coins_ledger")]
    effects = ["io"]
    pre = [
        "Input satisfies createVoteInputSchema (valid YYYY-season, 1..500 unique annict_id items, coin_value 1..100).",
    ]
    post = [
        "The caller has exactly one non-deleted vote group for the season, holding one row per voted anime.",
        "Updating keeps the group's created_id, so the shared result URL stays valid.",
    ]
    errors = {
        "ValidationError": "Throws 'Failed to create vote data' before touching Supabase.",
        "AuthenticationError": "Throws 'Authentication required' when getUser() does not yield a user.",
        "conflict": "Returned when the caller's current vote is not the one being edited; nothing is written.",
        "SaveError": "Throws 'Failed to save vote data' without leaking raw database errors.",
    }
    satisfies = [ref.requirement("seasonal_coin_voting"), ref.requirement("public_result_sharing")]
    preserves = [
        ref.invariant("vote_payload_bounds"),
        ref.invariant("vote_owner_isolation_and_column_grants"),
        ref.invariant("vote_group_integrity_and_locking"),
    ]
}

delete_vote = ael.Operation(ref.component("voting"), "delete_vote") {
    title = "Soft-delete owned vote group"
    statement = "Validates UUID createdId, verifies ownership, and idempotently sets deleted_at on matching rows."
    interface = ref.interface("vote_server_actions")
    reads = [ref.component("voting").state("coins_ledger")]
    writes = [ref.component("voting").state("coins_ledger")]
    effects = ["io"]
    pre = [
        "createdId matches UUID v4 schema (voteGroupIdSchema).",
        "User session exists and matches row user_id.",
    ]
    post = [
        "All rows in the group have deleted_at set and disappear from public_coins_* and coin_value_view_*.",
    ]
    errors = {
        "false": "Returned on invalid UUID, unauthenticated caller, missing/foreign group, or DB update error.",
    }
    preserves = [
        ref.invariant("vote_payload_bounds"),
        ref.invariant("vote_owner_isolation_and_column_grants"),
    ]
}

security.Label(ref.component("voting").operation("create_vote")) {
    sanitizes = [
        ref.invariant("vote_payload_bounds"),
        ref.invariant("vote_owner_isolation_and_column_grants"),
    ]
}

security.Label(ref.component("voting").operation("delete_vote")) {
    sanitizes = [
        ref.invariant("vote_payload_bounds"),
        ref.invariant("vote_owner_isolation_and_column_grants"),
    ]
}

submit_vote_ui = ael.Operation(ref.component("feature_ui"), "submit_vote_ui") {
    title = "Confirm and submit vote"
    statement = "Locks double-submission in VoteConfirm, prepares a Supabase session in the browser, and forwards Jotai coin allocations and the edited vote ID to createVoteAction."
    calls = [ref.component("voting").operation("create_vote")]
    effects = ["io"]
    post = [
        "Provisions an anonymous Supabase session via ensureVoterSession when the browser has no valid user session.",
        "Clears draft Jotai atoms and navigates to /results?id=<resultId> upon success.",
    ]
}

max_coins_per_anime = ael.Measure("max_coins_per_anime") {
    title = "Maximum coins per anime"
    statement = "Maximum integer coin allocation permitted for a single anime in one vote."
    scope = [ref.component("voting")]
    unit = "coins"
}

max_items_per_vote = ael.Measure("max_items_per_vote") {
    title = "Maximum works per vote submission"
    statement = "Maximum distinct anime entries permitted in a single vote group."
    scope = [ref.component("voting")]
    unit = "items"
}

vote_payload_bounds = ael.Invariant("vote_payload_bounds") {
    title = "Bounded unique vote payloads"
    statement = "createVoteAction accepts 1 to 500 unique positive int4 anime IDs with 1 to 100 coins each, and delete accepts only UUIDs."
    category = "safety"
    scope = [ref.component("voting")]
    bounds = [
        ael.Bound {
            measure = ref.measure("max_coins_per_anime")
            op = "<="
            limit = 100
        },
        ael.Bound {
            measure = ref.measure("max_items_per_vote")
            op = "<="
            limit = 500
        },
    ]
    rationale = "Matches SQL CHECK (coin_value BETWEEN 1 AND 100) and prevents oversized inserts or malformed group IDs."
}

vote_owner_isolation_and_column_grants = ael.Invariant("vote_owner_isolation_and_column_grants") {
    title = "Owner RLS and column grants"
    statement = "Direct table SELECT/UPDATE is restricted to auth.uid() = user_id with UPDATE limited to deleted_at; public reads use security_barrier views."
    category = "security"
    scope = [ref.component("voting")]
    rationale = "Prevents callers from reading other users' delete_id/user_id or tampering with coin_value/created_at via PostgREST."
}

vote_group_integrity_and_locking = ael.Invariant("vote_group_integrity_and_locking") {
    title = "Trigger-enforced vote group integrity"
    statement = "BEFORE INSERT trigger check_vote_group takes a transaction advisory lock and rejects foreign, cross-season, deleted, or duplicate-anime rows."
    category = "consistency"
    scope = [ref.component("voting")]
    rationale = "Prevents attaching unauthorized rows to someone else's publicly shared created_id."
}

migrations_bootstrap_and_preserve_data = ael.Invariant("migrations_bootstrap_and_preserve_data") {
    title = "Idempotent schema bootstrap and preservation"
    statement = "Ordered SQL migrations bootstrap a clean database without legacy tables and preserve existing rows across hardening."
    category = "safety"
    scope = [ref.component("voting")]
    rationale = "Ensures local dev, fresh environments, and production upgrades remain consistent without data loss."
}

column_grants_and_public_views_over_rls_select_all = ael.Decision("column_grants_and_public_views_over_rls_select_all") {
    title = "Column grants and public views"
    statement = "Base tables coins_prod/coins_dev allow owner-only RLS with column-scoped INSERT/UPDATE, while public results read security_barrier views."
    rationale = "Original select_all RLS leaked user_id and delete_id, and full-row owner UPDATE allowed PostgREST tampering with coin totals."
    rejected_alternatives = {
        "rls_select_all_on_base_table": "Exposes user_id, delete_id, and pseudo_user_id to anonymous PostgREST queries.",
        "table_wide_update_policy": "Allows row owners to rewrite coin_value, season, user_id, or created_at directly via Supabase API.",
        "legacy_user_id_is_null_update": "Allowed any authenticated user to soft-delete migrated or withdrawn users' votes.",
    }
    motivated_by = [ref.invariant("vote_owner_isolation_and_column_grants"), ref.invariant("vote_group_integrity_and_locking")]
    governs = [ref.component("voting").state("coins_ledger"), ref.interface("public_vote_views")]
}

impl.Bind(ref.component("voting").operation("create_vote")) {
    code = [
        impl.symbol("createVoteAction", file="src/lib/vote-create-action.ts", purpose="Server action validating input, checking auth, and saving the vote"),
        impl.symbol("createVoteInputSchema", file="src/lib/vote-input.ts", purpose="Zod schema enforcing season format, unique anime IDs, and bounds"),
    ]
    verified_by = [
        impl.symbol("vote_input_bounds_payloads_and_rejects_duplicate_anime_ids", file="tests/security.test.ts"),
        impl.file("tests/database-security.test.ts", purpose="PGlite tests verifying RLS, column grants, and check_vote_group trigger"),
        impl.file("tests/save-vote.test.ts", purpose="PGlite tests verifying one vote per user and season, in-place updates, and conflicts"),
    ]
}

impl.Bind(ref.component("voting").operation("delete_vote")) {
    code = [
        impl.symbol("handleDeleteVote", file="src/lib/vote-delete-action.ts", purpose="Server action validating UUID and soft-deleting user-owned votes"),
        impl.symbol("voteGroupIdSchema", file="src/lib/vote-input.ts", purpose="UUID validation schema for vote group IDs"),
    ]
    verified_by = [
        impl.symbol("vote_deletion_only_accepts_uuid_group_ids", file="tests/security.test.ts"),
        impl.file("tests/database-security.test.ts", purpose="PGlite tests verifying owner-only deleted_at update"),
    ]
}

impl.Bind(ref.component("voting").state("coins_ledger")) {
    code = [
        impl.file("supabase/migrations/20261010000000_harden_vote_access.sql", purpose="Defines public_coins_* views, owner RLS, column grants, and check_vote_group trigger"),
        impl.file("supabase/migrations/20261227000000_add_save_vote.sql", purpose="Defines save_vote_prod and save_vote_dev"),
    ]
    verified_by = [
        impl.file("tests/database-security.test.ts", purpose="Enforces permissions and row preservation across coins_prod and coins_dev in PGlite"),
        impl.file("tests/migration-bootstrap.test.ts", purpose="Verifies fresh bootstrap and idempotent legacy import"),
    ]
}

impl.Bind(ref.invariant("vote_payload_bounds")) {
    verified_by = [
        impl.symbol("vote_input_bounds_payloads_and_rejects_duplicate_anime_ids", file="tests/security.test.ts"),
        impl.symbol("vote_deletion_only_accepts_uuid_group_ids", file="tests/security.test.ts"),
    ]
}

impl.Bind(ref.invariant("vote_owner_isolation_and_column_grants")) {
    verified_by = [
        impl.file("tests/database-security.test.ts", purpose="Verifies anon denial, view column filtering, owner-only update, and column grants"),
    ]
}

impl.Bind(ref.invariant("migrations_bootstrap_and_preserve_data")) {
    verified_by = [
        impl.symbol("all_migrations_bootstrap_a_fresh_database_without_legacy_tables", file="tests/migration-bootstrap.test.ts"),
        impl.symbol("legacy_import_preserves_source_data_and_remains_idempotent", file="tests/migration-bootstrap.test.ts"),
    ]
}

impl.Bind(ref.measure("max_coins_per_anime")) {
    verified_by = [
        impl.symbol("vote_input_bounds_payloads_and_rejects_duplicate_anime_ids", file="tests/security.test.ts"),
    ]
}

impl.Bind(ref.measure("max_items_per_vote")) {
    verified_by = [
        impl.symbol("vote_input_bounds_payloads_and_rejects_duplicate_anime_ids", file="tests/security.test.ts"),
    ]
}

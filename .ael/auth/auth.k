import ael
import ael.impl
import ael.ref
import packs.security as security

oauth_callback_http = ael.Interface("oauth_callback_http") {
    title = "OAuth and OTP callback routes"
    statement = "HTTP GET endpoints /auth/callback and /auth/confirm handling Supabase auth exchange and redirect."
    mechanism = "api"
    preserves = [ref.invariant("oauth_redirect_trusted_origin_only")]
}

security.Bind(ref.interface("oauth_callback_http")) {
    integrity = "untrusted"
    confidentiality = "public"
}

annict_userinfo_adapter = ael.Interface("annict_userinfo_adapter") {
    title = "GoTrue Annict userinfo proxy"
    statement = "HTTP GET /api/annict-userinfo converting Annict /v1/me payloads to minimal GoTrue OIDC claims."
    mechanism = "api"
}

delete_user_edge_rpc = ael.Interface("delete_user_edge_rpc") {
    title = "Supabase delete-user Edge Function"
    statement = "Authenticated POST endpoint executing account pseudonymization and auth.admin.deleteUser."
    mechanism = "api"
    preserves = [ref.invariant("non_anonymous_account_deletion")]
}

oauth_callback = ael.Operation(ref.component("auth_web"), "oauth_callback") {
    title = "Handle OAuth callback redirect"
    statement = "Exchanges OAuth code via Supabase and redirects to trusted APP_URL/Vercel origin and sanitized next path."
    interface = ref.interface("oauth_callback_http")
    effects = ["io"]
    pre = ["Query parameters code/next/intent/error are treated as untrusted."]
    post = [
        "Redirects only to getSiteOrigin() + sanitizeNextPath(next) with fixed error codes on failure.",
    ]
    preserves = [ref.invariant("oauth_redirect_trusted_origin_only")]
}

otp_confirm = ael.Operation(ref.component("auth_web"), "otp_confirm") {
    title = "Verify email OTP token"
    statement = "Validates EmailOtpType allowlist and token_hash before calling verifyOtp and redirecting on trusted origin."
    interface = ref.interface("oauth_callback_http")
    effects = ["io"]
    pre = ["type must belong to EMAIL_OTP_TYPES allowlist."]
    post = ["Redirects to trusted origin on success or /login?error=verification_error on failure."]
    preserves = [ref.invariant("oauth_redirect_trusted_origin_only")]
}

annict_oauth_actions = ael.Operation(ref.component("auth_web"), "annict_oauth_actions") {
    title = "Initiate Annict OAuth or link"
    statement = "Starts custom:annict OAuth signInWithOAuth or linkIdentity with trusted callback URL."
    effects = ["io"]
    post = ["Redirects browser to Supabase OAuth authorize URL or returns Japanese error message."]
    preserves = [ref.invariant("oauth_redirect_trusted_origin_only")]
}

delete_account = ael.Operation(ref.component("auth_web"), "delete_account") {
    title = "Trigger user account withdrawal"
    statement = "Rejects anonymous users, invokes delete-user Edge Function, signs out, and redirects home."
    calls = [ref.component("delete_user_fn").operation("delete_authenticated_user")]
    effects = ["io"]
    pre = ["Caller must be authenticated and non-anonymous (user && !user.is_anonymous)."]
    post = ["Signs out session and redirects to / on Edge Function success."]
    satisfies = [ref.requirement("account_withdrawal_anonymization")]
    preserves = [ref.invariant("non_anonymous_account_deletion")]
}

annict_userinfo_proxy = ael.Operation(ref.component("auth_web"), "annict_userinfo_proxy") {
    title = "Adapt and minimize Annict userinfo"
    statement = "Proxies Bearer token to Annict /v1/me with redirect: error and returns only sub, username, name, avatar, email."
    interface = ref.interface("annict_userinfo_adapter")
    effects = ["io"]
    pre = ["Authorization header matches Bearer <token>."]
    post = [
        "Returns Cache-Control: private, no-store JSON with id mapped to string sub and email_verified=true.",
    ]
}

delete_authenticated_user = ael.Operation(ref.component("delete_user_fn"), "delete_authenticated_user") {
    title = "Pseudonymize votes and delete user"
    statement = "Verifies non-anonymous JWT with service_role, inserts pseudo_users row, updates coins tables, and deletes auth user."
    interface = ref.interface("delete_user_edge_rpc")
    effects = ["io"]
    pre = [
        "Request is POST with valid Bearer JWT resolving to a non-anonymous auth.users row.",
    ]
    post = [
        "Existing coins_prod and coins_dev rows receive pseudo_user_id before auth.admin.deleteUser sets user_id NULL.",
    ]
    satisfies = [ref.requirement("account_withdrawal_anonymization")]
    preserves = [ref.invariant("non_anonymous_account_deletion")]
}

security.Bind(ref.component("auth_web").operation("oauth_callback")) {
    sanitizes = [ref.invariant("oauth_redirect_trusted_origin_only")]
}

security.Bind(ref.component("auth_web").operation("otp_confirm")) {
    sanitizes = [ref.invariant("oauth_redirect_trusted_origin_only")]
}

security.Bind(ref.component("auth_web").operation("delete_account")) {
    sanitizes = [ref.invariant("non_anonymous_account_deletion")]
}

oauth_redirect_trusted_origin_only = ael.Invariant("oauth_redirect_trusted_origin_only") {
    title = "Trusted origin and same-origin redirects"
    statement = "OAuth/OTP redirects build origins exclusively from APP_URL or VERCEL_PROJECT_PRODUCTION_URL and reject protocol-relative or control-char next paths."
    category = "security"
    scope = [ref.component("auth_web")]
    rationale = "Prevents Host/Origin header poisoning and browser tab/newline normalization open redirects."
}

annict_userinfo_minimized_without_unit_test = ael.Assumption("annict_userinfo_minimized_without_unit_test") {
    title = "Annict userinfo field minimization"
    statement = "GoTrue userinfo adapter strips record counts, notifications, and profile bio, forwarding only identity fields with no-store caching; not yet covered by automated tests."
    if_broken = "Extra Annict /v1/me fields leak into Supabase user_metadata or upstream redirects forward the Bearer token."
}

delete_user_edge_fn_not_integration_tested = ael.Assumption("delete_user_edge_fn_not_integration_tested") {
    title = "Edge function delete-user runtime behavior"
    statement = "Deno delete-user Edge Function verifies JWT, rejects anonymous users, and maps coins_prod/coins_dev to pseudo_users before deleteUser; verified by DB RLS tests rather than a Deno integration test."
    if_broken = "Account deletion could drop or orphan user votes or fail with service-role permissions mismatch."
}

non_anonymous_account_deletion = ael.Invariant("non_anonymous_account_deletion") {
    title = "Non-anonymous withdrawal preserving votes"
    statement = "Account deletion blocks anonymous sessions and tags votes with pseudo_users before deleting auth.users."
    category = "safety"
    scope = [ref.component("auth_web"), ref.component("delete_user_fn")]
    rationale = "Protects anonymous sessions from premature destruction while retaining anonymized seasonal vote totals."
}

supabase_gotrue_sub_from_userinfo = ael.Assumption("supabase_gotrue_sub_from_userinfo") {
    title = "GoTrue requires string sub claim"
    statement = "Supabase GoTrue custom OAuth provider expects a string sub field and email_verified=true from /api/annict-userinfo."
    if_broken = "Annict OAuth login and account linking fail during GoTrue userinfo parsing."
}

trusted_env_origin_over_request_headers = ael.Decision("trusted_env_origin_over_request_headers") {
    title = "Derive OAuth origin from config"
    statement = "getSiteOrigin resolves redirect origins from APP_URL or VERCEL_PROJECT_PRODUCTION_URL and requires HTTPS in production."
    rationale = "Trusting request Origin or X-Forwarded-Host headers allows attackers to redirect OAuth codes to hostile domains."
    rejected_alternatives = {
        "request_origin_or_forwarded_host": "Allows header-injected open redirect of OAuth callbacks.",
    }
    motivated_by = [ref.invariant("oauth_redirect_trusted_origin_only")]
    governs = [
        ref.component("auth_web").operation("oauth_callback"),
        ref.component("auth_web").operation("otp_confirm"),
        ref.component("auth_web").operation("annict_oauth_actions"),
    ]
}

pseudonymize_votes_on_account_deletion = ael.Decision("pseudonymize_votes_on_account_deletion") {
    title = "Pseudonymize votes before user delete"
    statement = "delete-user creates a pseudo_users ID and updates coins_prod/coins_dev before calling auth.admin.deleteUser."
    rationale = "Preserves historical seasonal vote tallies via ON DELETE SET NULL without leaving identifiable auth.users records."
    rejected_alternatives = {
        "cascade_delete_votes": "Alters historical public seasonal rankings whenever a user withdraws.",
    }
    motivated_by = [ref.requirement("account_withdrawal_anonymization")]
    governs = [ref.component("delete_user_fn").operation("delete_authenticated_user")]
}

impl.Bind(ref.component("auth_web").operation("oauth_callback")) {
    code = [
        impl.symbol("GET", file="src/app/auth/callback/route.ts", purpose="OAuth callback route handler"),
        impl.symbol("getSiteOrigin", file="src/lib/site-origin.ts", purpose="Resolves HTTPS deployment origin from environment"),
        impl.symbol("sanitizeNextPath", file="src/lib/auth-redirect.ts", purpose="Rejects non-relative, backslash, and control-character paths"),
    ]
    verified_by = [
        impl.symbol("oauth_next_paths_stay_on_the_same_origin", file="tests/security.test.ts"),
        impl.symbol("oauth_callback_origin_uses_deployment_configuration", file="tests/security.test.ts"),
    ]
}

impl.Bind(ref.component("auth_web").operation("otp_confirm")) {
    code = [
        impl.symbol("GET", file="src/app/auth/confirm/route.ts", purpose="Email OTP confirmation route handler"),
    ]
    verified_by = [
        impl.symbol("oauth_next_paths_stay_on_the_same_origin", file="tests/security.test.ts"),
        impl.symbol("oauth_callback_origin_uses_deployment_configuration", file="tests/security.test.ts"),
    ]
}

impl.Bind(ref.component("auth_web").operation("annict_oauth_actions")) {
    code = [
        impl.symbol("loginWithAnnict", file="src/lib/auth-actions.ts", purpose="Initiates custom:annict OAuth login"),
        impl.symbol("linkAnnict", file="src/lib/auth-actions.ts", purpose="Links custom:annict identity onto anonymous session"),
    ]
    verified_by = [
        impl.symbol("oauth_callback_origin_uses_deployment_configuration", file="tests/security.test.ts"),
    ]
}

impl.Bind(ref.component("auth_web").operation("delete_account")) {
    code = [
        impl.symbol("deleteAccount", file="src/lib/auth-actions.ts", purpose="Server action gating non-anonymous withdrawal and invoking delete-user"),
    ]
    verified_by = [
        impl.file("tests/database-security.test.ts", purpose="Verifies pseudo_users isolation and legacy NULL user_id behavior"),
    ]
}

impl.Bind(ref.component("auth_web").operation("annict_userinfo_proxy")) {
    code = [
        impl.symbol("GET", file="src/app/api/annict-userinfo/route.ts", purpose="Adapts Annict /v1/me to minimal GoTrue userinfo"),
    ]
}

impl.Bind(ref.component("delete_user_fn").operation("delete_authenticated_user")) {
    code = [
        impl.file("supabase/functions/delete-user/index.ts", purpose="Deno Edge Function handling JWT auth check, pseudo_users tagging, and user deletion"),
    ]
    verified_by = [
        impl.file("tests/database-security.test.ts", purpose="Verifies pseudo_users cannot be read by anon/authenticated and FK preservation"),
    ]
}

impl.Bind(ref.invariant("oauth_redirect_trusted_origin_only")) {
    verified_by = [
        impl.symbol("oauth_next_paths_stay_on_the_same_origin", file="tests/security.test.ts"),
        impl.symbol("oauth_callback_origin_uses_deployment_configuration", file="tests/security.test.ts"),
    ]
}

impl.Bind(ref.invariant("non_anonymous_account_deletion")) {
    verified_by = [
        impl.file("tests/database-security.test.ts", purpose="Guards pseudo_users isolation and vote retention when user_id becomes NULL"),
    ]
}

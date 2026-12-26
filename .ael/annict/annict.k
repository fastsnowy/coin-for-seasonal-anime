import ael
import ael.impl
import ael.ref

# --- config ---

app_env = ael.Config(ref.component("config"), "app_env") {
    aliases = ["config.config::vercel_env"]
    title = "Deployment environment table selector"
    statement = "Switches Supabase queries between coins_prod/public_coins_prod and coins_dev/public_coins_dev via APP_ENV."
    set_at = "boot"
    values = ["production", "preview_or_dev"]
    default = "preview_or_dev"
}

# --- supabase_client ---

create_server_client = ael.Operation(ref.component("supabase_client"), "create_server_client") {
    title = "Create server Supabase clients"
    statement = "Instantiates cookie-scoped SSR and cookie-free public Supabase clients using NEXT_PUBLIC_SUPABASE_URL and anon key."
    effects = ["io"]
    post = [
        "Swallows cookie write errors when invoked inside read-only Server Components.",
        "Skips SSR client creation when no sb-*-auth-token cookie is present for optional user lookups.",
    ]
}

session_proxy = ael.Operation(ref.component("supabase_client"), "session_proxy") {
    title = "Refresh existing Supabase session"
    statement = "Short-circuits requests without sb-*-auth-token cookies and refreshes existing sessions exclusively on authenticated SSR page routes."
    effects = ["io"]
    post = ["Restricts matcher to /my-votes, /mypage, /login, and /link so public/ISR pages, /api/, and /auth/ callbacks bypass proxy compute and never create anonymous users on browse."]
    preserves = [ref.invariant("proxy_skips_api_and_auth_routes")]
}

proxy_skips_api_and_auth_routes = ael.Invariant("proxy_skips_api_and_auth_routes") {
    title = "Proxy excludes API and auth routes"
    statement = "The session proxy matcher excludes /api/*, /auth/callback, and /auth/confirm so server-to-server callbacks do not create anonymous users."
    category = "consistency"
    scope = [ref.component("supabase_client")]
    rationale = "GoTrue calling /api/annict-userinfo would otherwise mint spurious anonymous Supabase accounts."
}

proxy_excludes_api_and_auth_routes = ael.Decision("proxy_excludes_api_and_auth_routes") {
    title = "Exclude API/auth paths from proxy"
    statement = "Next.js proxy matcher allowlists only authenticated SSR page routes (/my-votes, /mypage, /login, /link), excluding public/ISR pages, API, metadata, and auth callback routes."
    rationale = "Supabase GoTrue calling /api/annict-userinfo triggers an anonymous user creation on every OAuth login if not excluded, and running proxy on public/ISR pages adds needless auth work in front of cached responses."
    rejected_alternatives = {
        "global_matcher": "Causes every GoTrue /api/annict-userinfo callback to provision an orphan anonymous user.",
    }
    motivated_by = [ref.invariant("proxy_skips_api_and_auth_routes")]
    governs = [ref.component("supabase_client").operation("session_proxy")]
}

impl.Bind(ref.component("supabase_client").operation("create_server_client")) {
    code = [
        impl.symbol("createSupabaseServerClient", file="src/lib/supabase/server.ts", purpose="Cookie-scoped Supabase SSR server client"),
        impl.symbol("createSupabasePublicClient", file="src/lib/supabase/server.ts", purpose="Cookie-free public Supabase client for cacheable views"),
        impl.symbol("getOptionalServerUser", file="src/lib/supabase/server.ts", purpose="Returns null without Supabase init when auth cookie is absent"),
    ]
}

impl.Bind(ref.component("supabase_client").operation("session_proxy")) {
    code = [
        impl.symbol("proxy", file="src/proxy.ts", purpose="Refreshes existing Supabase session when auth cookie is present"),
        impl.symbol("config", file="src/proxy.ts", purpose="Allowlist matcher restricting session refresh to /my-votes, /mypage, /login, and /link"),
        impl.symbol("hasSupabaseAuthCookie", file="src/lib/supabase/cookies.ts", purpose="Detects sb-*-auth-token session cookies while ignoring PKCE verifiers"),
        impl.symbol("hasSupabaseAuthCookieInHeader", file="src/lib/supabase/cookies.ts", purpose="Detects sb-*-auth-token cookies in browser document.cookie strings"),
    ]
    verified_by = [
        impl.file("tests/origin-transfer-cache.test.ts", purpose="Verifies proxy allowlist matcher and document.cookie auth token detection"),
    ]
}

impl.Bind(ref.invariant("proxy_skips_api_and_auth_routes")) {
    verified_by = [
        impl.file("tests/origin-transfer-cache.test.ts", purpose="Verifies /api/*, /auth/callback, /auth/confirm, and public routes are excluded from proxy matcher"),
    ]
}

# --- anime_domain & annict_catalog ---

annict_graphql_client = ael.Interface("annict_graphql_client") {
    title = "Annict GraphQL query interface"
    statement = "Server-only GraphQL client reading ANNICT_TOKEN to query seasonal works and specific annictIds."
    mechanism = "api"
    preserves = [ref.invariant("graphql_query_input_validation"), ref.invariant("external_url_and_css_sanitization")]
}

build_season_query = ael.Operation(ref.component("anime_domain"), "build_season_query") {
    title = "Build validated season query"
    statement = "Validates YYYY-season format and JSON-encodes the season argument into the Annict GraphQL query."
    effects = []
    pre = ["season matches /^\\d{4}-(spring|summer|autumn|winter)$/."]
    errors = {"Error": "Throws 'Invalid season' before query interpolation."}
    preserves = [ref.invariant("graphql_query_input_validation")]
}

build_ids_query = ael.Operation(ref.component("anime_domain"), "build_ids_query") {
    title = "Build validated IDs query"
    statement = "Validates up to 500 positive int4 annictIds before constructing the GraphQL searchWorks query."
    effects = []
    pre = ["annictIds.length <= 500 and every ID is a safe integer in 1..2147483647."]
    errors = {"Error": "Throws 'Invalid anime IDs' before query interpolation."}
    preserves = [ref.invariant("graphql_query_input_validation")]
}

normalize_annict_works = ael.Operation(ref.component("anime_domain"), "normalize_annict_works") {
    title = "Normalize untrusted Annict works"
    statement = "Converts raw Annict works into Anime objects, stripping unsafe URLs, invalid handles, and no-image.jpg placeholders."
    effects = []
    post = [
        "officialSiteUrl and image URLs are restricted to http(s) without credentials.",
        "twitterUsername matches /^[A-Za-z0-9_]{1,15}$/ and no-image.jpg falls back to PLACEHOLDER_IMAGE.",
    ]
    preserves = [ref.invariant("external_url_and_css_sanitization")]
}

fetch_seasonal_anime = ael.Operation(ref.component("annict_catalog"), "fetch_seasonal_anime") {
    title = "Fetch and enrich Annict catalog"
    statement = "Queries Annict GraphQL API with ANNICT_TOKEN (redirect: error, 10s timeout) and enriches missing images via OGP proxy."
    interface = ref.interface("annict_graphql_client")
    calls = [
        ref.component("anime_domain").operation("build_season_query"),
        ref.component("anime_domain").operation("build_ids_query"),
        ref.component("anime_domain").operation("normalize_annict_works"),
        ref.component("og_proxy").operation("fetch_og_image_url"),
        ref.component("og_proxy").operation("sign_image_proxy_path"),
    ]
    effects = ["io"]
    pre = ["ANNICT_TOKEN environment variable is configured."]
    post = [
        "Non-Annict https:// images attach a signed /api/og-image fallback while http:// images rewrite directly to signed proxy URLs.",
        "Normalized Annict works (1h) and definitive OGP lookups (24h, backed by Data Cache) are cached in bounded memory; transient errors stay uncached and fall back to PLACEHOLDER_IMAGE.",
    ]
    satisfies = [ref.requirement("seasonal_coin_voting")]
    preserves = [ref.invariant("transient_ogp_errors_not_cached")]
}

graphql_query_input_validation = ael.Invariant("graphql_query_input_validation") {
    title = "GraphQL injection prevention"
    statement = "Season strings and annictIds arrays are validated by regex, int4 range, and count <= 500 before GraphQL string assembly."
    category = "security"
    scope = [ref.component("anime_domain")]
    rationale = "Season IDs and voted annict_ids reach Annict GraphQL queries authenticated by server ANNICT_TOKEN."
}

external_url_and_css_sanitization = ael.Invariant("external_url_and_css_sanitization") {
    title = "External URL and CSS sanitization"
    statement = "External URLs allow only http(s) without credentials, Twitter handles match 1..15 word chars, and CSS url() escapes quotes."
    category = "security"
    scope = [ref.component("anime_domain")]
    rationale = "Blocks javascript:/data: links, open Twitter path traversal, and CSS injection in anime tiles."
}

impl.Bind(ref.component("anime_domain").operation("build_season_query")) {
    code = [impl.symbol("GET_ANIME_DETAILS", file="src/gql/index.ts")]
    verified_by = [impl.symbol("graphql_builders_reject_injected_strings_and_invalid_ids", file="tests/security.test.ts")]
}

impl.Bind(ref.component("anime_domain").operation("build_ids_query")) {
    code = [impl.symbol("GET_ANIME_DETAILS_BY_IDS", file="src/gql/index.ts")]
    verified_by = [impl.symbol("graphql_builders_reject_injected_strings_and_invalid_ids", file="tests/security.test.ts")]
}

impl.Bind(ref.component("anime_domain").operation("normalize_annict_works")) {
    code = [
        impl.symbol("toAnimeList", file="src/lib/annict-works.ts"),
        impl.symbol("toSafeHttpUrl", file="src/lib/safe-url.ts"),
        impl.symbol("toCssUrl", file="src/lib/safe-url.ts"),
    ]
    verified_by = [
        impl.symbol("annict_works_are_normalized_before_reaching_the_ui", file="tests/security.test.ts"),
        impl.symbol("annict_s_shared_no_image_placeholder_is_not_treated_as_a_real_image", file="tests/security.test.ts"),
        impl.symbol("external_urls_from_annict_are_limited_to_http_s", file="tests/security.test.ts"),
    ]
}

impl.Bind(ref.component("annict_catalog").operation("fetch_seasonal_anime")) {
    code = [
        impl.symbol("getAnimeByYearAndSeason", file="src/lib/anime-data.ts"),
        impl.symbol("getAnimeByIds", file="src/lib/anime-data.ts"),
        impl.symbol("withOfficialSiteImages", file="src/lib/anime-data.ts"),
        impl.symbol("createTtlCache", file="src/lib/anime-cache.ts"),
    ]
    verified_by = [
        impl.symbol("ogp_fetch_failures_are_classified_so_only_definitive_results_get_cached", file="tests/security.test.ts"),
        impl.file("tests/origin-transfer-cache.test.ts", purpose="Verifies bounded TTL cache, in-flight deduplication, and non-caching of transient errors"),
    ]
}

impl.Bind(ref.invariant("graphql_query_input_validation")) {
    verified_by = [impl.symbol("graphql_builders_reject_injected_strings_and_invalid_ids", file="tests/security.test.ts")]
}

impl.Bind(ref.invariant("external_url_and_css_sanitization")) {
    verified_by = [
        impl.symbol("external_urls_from_annict_are_limited_to_http_s", file="tests/security.test.ts"),
        impl.symbol("annict_works_are_normalized_before_reaching_the_ui", file="tests/security.test.ts"),
        impl.symbol("annict_s_shared_no_image_placeholder_is_not_treated_as_a_real_image", file="tests/security.test.ts"),
    ]
}

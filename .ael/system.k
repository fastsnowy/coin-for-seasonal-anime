import ael
import ael.impl
import ael.ref
import packs.security as security

# --- External dependencies ---

supabase_sdk = ael.Component("supabase_sdk") {
    title = "Supabase JS and SSR SDKs"
    statement = "Provides cookie-aware SSR and browser clients for Supabase Auth and PostgREST queries."
    external = True
}

impl.Bind(ref.component("supabase_sdk")) {
    packages = ["@supabase/ssr", "@supabase/supabase-js"]
}

undici_http = ael.Component("undici_http") {
    title = "Undici HTTP client"
    statement = "Executes outbound HTTP requests with custom connect-time DNS lookup dispatchers."
    external = True
}

impl.Bind(ref.component("undici_http")) {
    packages = ["undici"]
}

# --- Core internal components ---

config = ael.Component("config") {
    title = "Deployment configuration"
    statement = "Provides environment-switched database identifiers, public Supabase coordinates, and Next.js security headers."
    forbids = [
        ael.Forbid(ref.component("anime_domain")) { reason = "Configuration is a zero-dependency stability root." },
        ael.Forbid(ref.component("shared_ui")) { reason = "Configuration must not depend on UI primitives." },
        ael.Forbid(ref.component("supabase_client")) { reason = "Configuration must not import database clients." },
        ael.Forbid(ref.component("voting")) { reason = "Configuration must not depend on voting actions." },
        ael.Forbid(ref.component("auth")) { reason = "Configuration must not depend on auth handlers." },
        ael.Forbid(ref.component("og_proxy")) { reason = "Configuration must not depend on OGP scraping." },
        ael.Forbid(ref.component("annict_catalog")) { reason = "Configuration must not depend on Annict fetching." },
        ael.Forbid(ref.component("feature_ui")) { reason = "Configuration must not depend on UI components." },
        ael.Forbid(ref.component("pages")) { reason = "Configuration must not depend on App Router pages." },
    ]
}

impl.Bind(ref.component("config")) {
    owns = [
        impl.glob("src/config/**", "Deployment constants and environment-selected table and view names"),
        impl.glob("next.config.ts", "HTTP security headers, legacy result URL rewrites, and Next.js runtime configuration"),
    ]
    code = [
        impl.symbol("nextConfig", file="next.config.ts", purpose="Enforces security headers and rewrites legacy /results?id=<uuid> links to ISR /results/:id"),
    ]
}

shared_ui = ael.Component("shared_ui") {
    title = "Shared UI primitives"
    statement = "Provides stateless accessible Radix and shadcn UI building blocks and Tailwind class merging."
    forbids = [
        ael.Forbid(ref.component("config")) { reason = "Design-system primitives remain independent of app deployment config." },
        ael.Forbid(ref.component("anime_domain")) { reason = "Design-system primitives remain domain-agnostic." },
        ael.Forbid(ref.component("supabase_client")) { reason = "UI primitives must never access Supabase directly." },
        ael.Forbid(ref.component("voting")) { reason = "UI primitives must not invoke vote mutations." },
        ael.Forbid(ref.component("auth")) { reason = "UI primitives must not invoke auth actions." },
        ael.Forbid(ref.component("og_proxy")) { reason = "UI primitives must not touch OGP secrets or proxy logic." },
        ael.Forbid(ref.component("annict_catalog")) { reason = "UI primitives must not import server Annict fetchers." },
        ael.Forbid(ref.component("vote_state")) { reason = "UI primitives must not depend on global Jotai vote state." },
        ael.Forbid(ref.component("feature_ui")) { reason = "Base UI primitives must not depend upward on feature components." },
        ael.Forbid(ref.component("pages")) { reason = "Base UI primitives must not depend upward on pages." },
        ael.Forbid(ref.component("supabase_sdk")) { reason = "UI primitives must not bundle Supabase SDK clients." },
        ael.Forbid(ref.component("undici_http")) { reason = "UI primitives run in React and must not import undici." },
    ]
}

impl.Bind(ref.component("shared_ui")) {
    owns = [
        impl.glob("src/components/ui/**", "Radix and shadcn UI primitive components"),
        impl.glob("src/lib/utils.ts", "Tailwind CSS class merge helper"),
    ]
}

anime_domain = ael.Component("anime_domain") {
    title = "Pure anime domain"
    statement = "Normalizes Annict payloads, validates GraphQL inputs, sanitizes external URLs, and computes JST seasons."
    forbids = [
        ael.Forbid(ref.component("config")) { reason = "Pure domain logic remains independent of environment variables." },
        ael.Forbid(ref.component("shared_ui")) { reason = "Pure domain logic must not depend on React or UI components." },
        ael.Forbid(ref.component("supabase_client")) { reason = "Pure domain logic must remain free of database or cookie I/O." },
        ael.Forbid(ref.component("og_proxy")) { reason = "Pure domain logic must remain free of network fetching and secrets." },
        ael.Forbid(ref.component("annict_catalog")) { reason = "Pure domain logic must not depend on server-only Annict fetchers." },
        ael.Forbid(ref.component("voting")) { reason = "Pure domain logic must not depend on vote Server Actions." },
        ael.Forbid(ref.component("auth")) { reason = "Pure domain logic must not depend on auth flows." },
        ael.Forbid(ref.component("vote_state")) { reason = "Pure domain logic must not depend on Jotai browser atoms." },
        ael.Forbid(ref.component("feature_ui")) { reason = "Pure domain logic must not depend upward on UI components." },
        ael.Forbid(ref.component("pages")) { reason = "Pure domain logic must not depend upward on pages." },
        ael.Forbid(ref.component("supabase_sdk")) { reason = "Pure domain logic must not import Supabase SDK." },
        ael.Forbid(ref.component("undici_http")) { reason = "Pure domain logic must not perform HTTP I/O." },
    ]
}

impl.Bind(ref.component("anime_domain")) {
    owns = [
        impl.glob("src/app/types/**", "Raw Annict GraphQL response type definitions"),
        impl.glob("src/gql/**", "Validated Annict GraphQL query builders"),
        impl.glob("src/lib/annict-works.ts", "Pure normalization of untrusted Annict work records"),
        impl.glob("src/lib/safe-url.ts", "HTTP(S), Twitter username, and CSS URL sanitization"),
        impl.glob("src/lib/seasons.ts", "Current, next, and past anime season resolution"),
        impl.glob("src/lib/date-utils.ts", "Asia/Tokyo timezone conversion helper"),
    ]
}

og_proxy = ael.Component("og_proxy") {
    title = "OGP scraper and image proxy"
    statement = "Scrapes official-site OGP metadata with SSRF guards and serves HMAC-signed external images."
    uses = [
        ael.Use(ref.component("anime_domain")) {
            purpose = "Validates extracted OGP image and proxy target URLs as safe http(s) URLs."
        },
        ael.Use(ref.component("undici_http")) {
            purpose = "Issues outbound HTTP GET requests through connect-time DNS-pinned Agent."
        },
    ]
    forbids = [
        ael.Forbid(ref.component("supabase_client")) { reason = "OGP proxy is stateless and isolated from database/auth state." },
        ael.Forbid(ref.component("voting")) { reason = "OGP proxy must not access voting mutations." },
        ael.Forbid(ref.component("auth")) { reason = "OGP proxy must not couple to user auth flows." },
        ael.Forbid(ref.component("annict_catalog")) { reason = "OGP proxy is a lower-level transport utility consumed by annict_catalog." },
        ael.Forbid(ref.component("feature_ui")) { reason = "OGP proxy must not depend on React UI." },
        ael.Forbid(ref.component("pages")) { reason = "OGP proxy must not depend on App Router pages." },
        ael.Forbid(ref.component("vote_state")) { reason = "OGP proxy must not depend on client state." },
        ael.Forbid(ref.component("supabase_sdk")) { reason = "OGP proxy has no Supabase dependency." },
    ]
    implements = [ref.interface("public_http_image_proxy")]
}

impl.Bind(ref.component("og_proxy")) {
    owns = [
        impl.glob("src/lib/og-image.ts", "SSRF-hardened outbound HTTP client, DNS pin lookup, and OGP parser"),
        impl.glob("src/lib/og-image-proxy.ts", "HMAC-SHA256 image URL signing, verification, and MIME/size checks"),
        impl.glob("src/lib/og-image-secret.ts", "Server-only HMAC secret derivation"),
        impl.glob("src/app/api/og-image/**", "Signed same-origin image proxy route handler"),
    ]
}

annict_catalog = ael.Component("annict_catalog") {
    title = "Annict catalog fetcher"
    statement = "Queries the Annict GraphQL API on the server and enriches missing thumbnails via cached OGP."
    uses = [
        ael.Use(ref.component("anime_domain")) {
            purpose = "Builds validated GraphQL queries and normalizes raw Annict works into Anime records."
        },
        ael.Use(ref.component("og_proxy")) {
            purpose = "Fetches missing official-site OGP images and wraps non-Annict URLs in signed proxy paths."
        },
    ]
    forbids = [
        ael.Forbid(ref.component("supabase_client")) { reason = "Catalog fetching is user-independent and decoupled from Supabase." },
        ael.Forbid(ref.component("voting")) { reason = "Catalog fetching must not mutate votes." },
        ael.Forbid(ref.component("auth")) { reason = "Catalog fetching must not depend on auth sessions." },
        ael.Forbid(ref.component("feature_ui")) { reason = "Server-only catalog fetcher must not import client UI." },
        ael.Forbid(ref.component("pages")) { reason = "Catalog fetcher must not depend upward on pages." },
        ael.Forbid(ref.component("vote_state")) { reason = "Catalog fetcher must not depend on client atoms." },
        ael.Forbid(ref.component("supabase_sdk")) { reason = "Catalog fetcher does not use Supabase SDK." },
        ael.Forbid(ref.component("undici_http")) { reason = "Catalog fetcher delegates SSRF-guarded external HTTP to og_proxy." },
    ]
    implements = [ref.interface("annict_graphql_client")]
}

impl.Bind(ref.component("annict_catalog")) {
    owns = [
        impl.glob("src/lib/anime-data.ts", "Server-only Annict GraphQL client and OGP thumbnail enrichment"),
        impl.glob("src/lib/anime-cache.ts", "Bounded in-memory TTL cache with in-flight deduplication"),
    ]
}

supabase_client = ael.Component("supabase_client") {
    title = "Supabase client and session proxy"
    statement = "Constructs cookie-scoped and public cookie-free Supabase clients and refreshes existing sessions in the Next.js proxy."
    uses = [
        ael.Use(ref.component("config")) {
            purpose = "Reads NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY constants."
        },
        ael.Use(ref.component("supabase_sdk")) {
            purpose = "Creates SSR and browser Supabase clients using @supabase/ssr."
        },
    ]
    forbids = [
        ael.Forbid(ref.component("annict_catalog")) { reason = "Supabase client layer must stay decoupled from Annict fetching." },
        ael.Forbid(ref.component("og_proxy")) { reason = "Supabase client layer must stay decoupled from OGP proxying." },
        ael.Forbid(ref.component("voting")) { reason = "Supabase client layer must not depend upward on voting actions." },
        ael.Forbid(ref.component("auth")) { reason = "Supabase client layer must not depend upward on auth routes." },
        ael.Forbid(ref.component("feature_ui")) { reason = "Supabase client layer must not depend on UI." },
        ael.Forbid(ref.component("pages")) { reason = "Supabase client layer must not depend on pages." },
    ]
}

impl.Bind(ref.component("supabase_client")) {
    owns = [
        impl.glob("src/lib/supabase/**", "Browser and server Supabase SSR client factories"),
        impl.glob("src/lib/supabaseClient.ts", "Legacy re-export of the server Supabase client factory"),
        impl.glob("src/lib/schema.ts", "Generated PostgreSQL Database, table, and view types"),
        impl.glob("src/proxy.ts", "Next.js request proxy refreshing existing Supabase sessions"),
    ]
}

voting = ael.Component("voting") {
    title = "Vote persistence actions"
    statement = "Validates vote submissions and soft-deletions on the server before writing user-owned coin rows."
    uses = [
        ael.Use(ref.component("config")) {
            purpose = "Selects coins_prod or coins_dev via DB_TABLES.COINS."
        },
        ael.Use(ref.component("supabase_client")) {
            purpose = "Obtains cookie-authenticated Supabase server client and Database insert types."
        },
    ]
    forbids = [
        ael.Forbid(ref.component("annict_catalog")) { reason = "Vote persistence must not fetch Annict metadata at write time." },
        ael.Forbid(ref.component("og_proxy")) { reason = "Vote persistence must not interact with OGP image fetching." },
        ael.Forbid(ref.component("auth")) { reason = "Vote persistence checks auth.getUser() via supabase_client without coupling to OAuth." },
        ael.Forbid(ref.component("feature_ui")) { reason = "Server actions must not import UI components." },
        ael.Forbid(ref.component("pages")) { reason = "Server actions must not depend on App Router pages." },
        ael.Forbid(ref.component("vote_state")) { reason = "Server actions must not import browser Jotai state." },
        ael.Forbid(ref.component("supabase_sdk")) { reason = "Vote persistence must obtain cookie-scoped clients through supabase_client." },
        ael.Forbid(ref.component("undici_http")) { reason = "Vote persistence does not perform external HTTP requests." },
    ]
    implements = [ref.interface("vote_server_actions"), ref.interface("public_vote_views")]
}

impl.Bind(ref.component("voting")) {
    owns = [
        impl.glob("src/lib/vote-input.ts", "Zod schemas for vote creation payloads and UUID group IDs"),
        impl.glob("src/lib/vote-create-action.ts", "Server action generating group/delete IDs and inserting votes"),
        impl.glob("src/lib/vote-delete-action.ts", "Server action soft-deleting user-owned vote groups"),
    ]
}

auth = ael.Component("auth") {
    title = "Authentication and account lifecycle"
    statement = "Coordinates Annict OAuth linking, redirect validation, userinfo minimization, and account withdrawal."
    forbids = [
        ael.Forbid(ref.component("annict_catalog")) { reason = "Authentication flows must stay isolated from anime catalog scraping." },
        ael.Forbid(ref.component("og_proxy")) { reason = "Authentication flows must stay isolated from OGP image proxying." },
        ael.Forbid(ref.component("voting")) { reason = "Authentication flows must stay decoupled from vote submission actions." },
        ael.Forbid(ref.component("feature_ui")) { reason = "Auth routes and actions must not depend upward on UI components." },
        ael.Forbid(ref.component("pages")) { reason = "Auth routes and actions must not depend upward on pages." },
        ael.Forbid(ref.component("vote_state")) { reason = "Auth flows must not depend on browser voting state." },
        ael.Forbid(ref.component("undici_http")) { reason = "Auth flows do not use custom undici SSRF agents." },
    ]
}

auth_web = ael.Component("auth_web") {
    title = "Web auth and callbacks"
    statement = "Handles Annict OAuth actions, safe callback redirects, OTP confirmation, and GoTrue userinfo filtering."
    parent = ref.component("auth")
    uses = [
        ael.Use(ref.component("supabase_client")) {
            purpose = "Obtains server Supabase client for OAuth, OTP verification, and delete-user edge invocation."
        },
        ael.Use(ref.component("supabase_sdk")) {
            purpose = "Imports EmailOtpType type definition in auth/confirm route handler."
        },
        ael.Use(ref.component("delete_user_fn")) {
            via = [ref.interface("delete_user_edge_rpc")]
            purpose = "Invokes Supabase delete-user Edge Function during non-anonymous account withdrawal."
        },
    ]
    implements = [ref.interface("oauth_callback_http"), ref.interface("annict_userinfo_adapter")]
}

impl.Bind(ref.component("auth_web")) {
    owns = [
        impl.glob("src/lib/auth-actions.ts", "Server actions for Annict OAuth login, link, sign-out, and account deletion"),
        impl.glob("src/lib/auth-redirect.ts", "Same-origin path sanitization and auth toast URL builders"),
        impl.glob("src/lib/site-origin.ts", "Trusted deployment origin resolution from environment variables"),
        impl.glob("src/app/auth/**", "OAuth callback and email OTP confirmation route handlers"),
        impl.glob("src/app/api/annict-userinfo/**", "GoTrue userinfo adapter minimizing Annict profile fields"),
    ]
}

delete_user_fn = ael.Component("delete_user_fn") {
    title = "Account deletion edge function"
    statement = "Anonymizes user votes via pseudo_users and removes the Supabase auth user with service-role privileges."
    parent = ref.component("auth")
    implements = [ref.interface("delete_user_edge_rpc")]
}

impl.Bind(ref.component("delete_user_fn")) {
    owns = [
        impl.glob("supabase/functions/delete-user/**", "Deno Edge Function executing privileged account deletion"),
    ]
}

vote_state = ael.Component("vote_state") {
    title = "Client vote draft state"
    statement = "Manages in-browser Jotai atoms for draft coin allocations and selected anime seasons."
    uses = [
        ael.Use(ref.component("anime_domain")) {
            purpose = "Initializes selected year and season atoms from JST current season."
        },
    ]
    forbids = [
        ael.Forbid(ref.component("supabase_client")) { reason = "Browser Jotai atoms must not import server Supabase clients." },
        ael.Forbid(ref.component("annict_catalog")) { reason = "Browser Jotai atoms must not import server-only Annict fetchers." },
        ael.Forbid(ref.component("og_proxy")) { reason = "Browser Jotai atoms must not import OGP secrets or proxy helpers." },
        ael.Forbid(ref.component("voting")) { reason = "State atoms hold draft selections without directly invoking Server Actions." },
        ael.Forbid(ref.component("auth")) { reason = "Vote draft state is independent of auth actions." },
        ael.Forbid(ref.component("feature_ui")) { reason = "State atoms must not depend upward on UI components." },
        ael.Forbid(ref.component("pages")) { reason = "State atoms must not depend upward on pages." },
        ael.Forbid(ref.component("supabase_sdk")) { reason = "Browser state atoms must not import Supabase SDK." },
        ael.Forbid(ref.component("undici_http")) { reason = "Browser state atoms cannot use Node undici." },
    ]
}

impl.Bind(ref.component("vote_state")) {
    owns = [
        impl.glob("src/global/**", "Jotai atoms and derived selectors for draft coin bets"),
    ]
}

feature_ui = ael.Component("feature_ui") {
    title = "Interactive feature components"
    statement = "Renders anime cards, vote confirmation sheets, history cards, navigation, and account dialogs."
    uses = [
        ael.Use(ref.component("shared_ui")) {
            purpose = "Composes buttons, dialogs, sheets, dropdown menus, and cn() styling."
        },
        ael.Use(ref.component("anime_domain")) {
            purpose = "Reads Anime types, season names, JST dates, PLACEHOLDER_IMAGE, and toCssUrl."
        },
        ael.Use(ref.component("vote_state")) {
            purpose = "Reads and mutates draft coin allocations in Jotai atoms."
        },
        ael.Use(ref.component("voting")) {
            via = [ref.interface("vote_server_actions")]
            purpose = "Submits and soft-deletes votes via Next.js Server Actions."
        },
        ael.Use(ref.component("auth_web")) {
            purpose = "Triggers Annict OAuth login, linking, sign-out, and account deletion Server Actions."
        },
        ael.Use(ref.component("config")) {
            purpose = "Displays siteName in SiteHeader."
        },
        ael.Use(ref.component("supabase_client")) {
            purpose = "Reads current user metadata in the client UserMenu only when an auth cookie exists."
        },
    ]
    forbids = [
        ael.Forbid(ref.component("annict_catalog")) { reason = "Server-only Annict API client with ANNICT_TOKEN must stay isolated in pages/server." },
        ael.Forbid(ref.component("og_proxy")) { reason = "UI components consume signed /api/og-image paths and must never access OG_IMAGE_PROXY_SECRET." },
        ael.Forbid(ref.component("pages")) { reason = "UI components must remain reusable below App Router pages." },
        ael.Forbid(ref.component("delete_user_fn")) { reason = "UI must invoke account deletion through auth_web Server Actions." },
        ael.Forbid(ref.component("supabase_sdk")) { reason = "UI components obtain Supabase clients only via supabase_client." },
        ael.Forbid(ref.component("undici_http")) { reason = "UI components must not import Node undici." },
    ]
}

impl.Bind(ref.component("feature_ui")) {
    owns = [
        impl.glob("src/components/*.tsx", "Feature UI and client-hydrated menu components"),
    ]
}

pages = ael.Component("pages") {
    title = "App Router pages and metadata"
    statement = "Composes Next.js App Router pages, layouts, error boundaries, and static Open Graph image routes."
    uses = [
        ael.Use(ref.component("feature_ui")) {
            purpose = "Renders headers, anime grids, rankings, results, vote history, and account controls."
        },
        ael.Use(ref.component("shared_ui")) {
            purpose = "Uses Button, Alert, Skeleton, and Toaster primitives."
        },
        ael.Use(ref.component("config")) {
            purpose = "Reads siteName, siteDescription, DB_TABLES, and DB_VIEWS."
        },
        ael.Use(ref.component("supabase_client")) {
            purpose = "Queries public vote views and user-owned coin history on the server."
        },
        ael.Use(ref.component("anime_domain")) {
            purpose = "Computes JST dates, season labels, and Anime domain types."
        },
        ael.Use(ref.component("annict_catalog")) {
            purpose = "Fetches seasonal anime lists and voted anime details on the server."
        },
        ael.Use(ref.component("auth_web")) {
            purpose = "Sanitizes next redirect paths and maps OAuth error codes on login and link pages."
        },
        ael.Use(ref.component("voting")) {
            purpose = "Validates UUID vote group IDs on shared result pages and OG routes."
        },
    ]
    forbids = [
        ael.Forbid(ref.component("og_proxy")) { reason = "Pages receive signed image proxy URLs via annict_catalog rather than touching proxy secrets." },
        ael.Forbid(ref.component("delete_user_fn")) { reason = "Pages delegate account deletion to auth_web Server Actions." },
        ael.Forbid(ref.component("supabase_sdk")) { reason = "Pages obtain Supabase clients through supabase_client." },
        ael.Forbid(ref.component("undici_http")) { reason = "Pages must not perform unguarded outbound HTTP with undici." },
    ]
    satisfies = [ref.requirement("seasonal_coin_voting"), ref.requirement("public_result_sharing")]
}

impl.Bind(ref.component("pages")) {
    owns = [
        impl.glob("src/app/*.tsx", "Root layout, home page, error boundaries, and app icons"),
        impl.glob("src/app/robots.ts", "Robots exclusion metadata route"),
        impl.glob("src/app/seasons/**", "Seasonal anime voting and ranking pages"),
        impl.glob("src/app/results/**", "Shared vote result pages"),
        impl.glob("src/app/my-votes/**", "User vote history page"),
        impl.glob("src/app/mypage/**", "Authenticated account overview page"),
        impl.glob("src/app/login/**", "Annict login page"),
        impl.glob("src/app/link/**", "Anonymous-to-Annict account linking page"),
        impl.glob("src/app/privacy/**", "Privacy policy page"),
        impl.glob("src/app/api/og/**", "Dynamic OG image route"),
        impl.glob("src/app/api/og.tsx", "Legacy OG image handler"),
    ]
}

# --- Security Pack privilege tiers ---

security.Bind(ref.component("feature_ui")) { privilege = "untrusted" }
security.Bind(ref.component("vote_state")) { privilege = "untrusted" }
security.Bind(ref.component("delete_user_fn")) { privilege = "privileged" }

# --- System-wide requirements & constraints ---

seasonal_coin_voting = ael.Requirement("seasonal_coin_voting") {
    title = "Seasonal anime coin voting"
    statement = "Users allocate 1 to 100 coins per seasonal anime anonymously or via Annict without registration."
    rationale = "Core product capability enabling frictionless anonymous voting and cross-device history via Annict OAuth."
}

public_result_sharing = ael.Requirement("public_result_sharing") {
    title = "Shareable vote result pages"
    statement = "Each submitted vote group exposes a read-only public result URL without leaking owner or deletion metadata."
    rationale = "Result URLs are shared on X and must render safely for any visitor while protecting delete_id and user_id."
}

account_withdrawal_anonymization = ael.Requirement("account_withdrawal_anonymization") {
    title = "Account withdrawal vote preservation"
    statement = "Linked users can delete their account while preserving existing votes as anonymized pseudo_user records."
    rationale = "Aggregate seasonal rankings remain intact after user withdrawal without retaining PII in auth.users."
}

vercel_nodejs_runtime = ael.Constraint("vercel_nodejs_runtime") {
    title = "Node.js 20+ and pnpm 12 runtime"
    statement = "Application targets Next.js 16 on Node.js >=20.18.1 with pinned pnpm 12.22.0 and Deno Edge Functions."
    category = "platform"
    scope = [ref.component("config"), ref.component("og_proxy"), ref.component("delete_user_fn")]
    rationale = "og_proxy relies on Node built-in dns/net/crypto and undici while delete-user runs on Supabase Deno."
}

next_config_security_headers_enforced = ael.Assumption("next_config_security_headers_enforced") {
    title = "HTTP security headers in next.config.ts"
    statement = "All Next.js routes emit X-Frame-Options DENY, nosniff, Referrer-Policy, and frame-ancestors 'none' CSP headers without an automated HTTP header test."
    if_broken = "Clickjacking or MIME-sniffing protections silently regress if next.config.ts headers() is modified."
}

# --- Cross-cutting flows ---

vote_submission_flow = ael.Flow("vote_submission_flow") {
    title = "Vote submission and sharing"
    mode = "pipeline"
    statement = "Draft client bets submit through a validated Server Action into RLS-protected coin tables and public result views."
    trigger = ref.component("feature_ui").operation("submit_vote_ui")
    steps = [
        ael.Step(ref.component("feature_ui").operation("submit_vote_ui")) {
            action = "Collects non-zero draft coins from Jotai atoms and invokes createVoteAction."
        },
        ael.Step(ref.component("voting").operation("create_vote")) {
            action = "Validates payload with Zod, ensures authenticated or lazily-created anonymous user, generates UUID and delete_id, and inserts rows."
        },
    ]
    satisfies = [ref.requirement("seasonal_coin_voting"), ref.requirement("public_result_sharing")]
    preserves = [ref.invariant("vote_payload_bounds"), ref.invariant("vote_group_integrity_and_locking")]
}

ogp_thumbnail_enrichment_flow = ael.Flow("ogp_thumbnail_enrichment_flow") {
    title = "Annict catalog and OGP enrichment"
    mode = "pipeline"
    statement = "Server catalog fetch normalizes Annict works, caches definitive OGP fallback URLs, and serves third-party images via signed proxy."
    trigger = ref.component("annict_catalog").operation("fetch_seasonal_anime")
    steps = [
        ael.Step(ref.component("annict_catalog").operation("fetch_seasonal_anime")) {
            action = "Queries Annict GraphQL with validated season or IDs and normalizes external URLs."
        },
        ael.Step(ref.component("og_proxy").operation("fetch_og_image_url")) {
            action = "Fetches official site HTML via SSRF-safe DNS-pinned agent for works lacking Annict images."
        },
        ael.Step(ref.component("og_proxy").operation("sign_image_proxy_path")) {
            action = "Attaches HMAC-signed /api/og-image fallback paths for external https:// images and rewrites http:// images directly to proxy paths."
        },
    ]
    preserves = [ref.invariant("ssrf_private_network_isolation"), ref.invariant("transient_ogp_errors_not_cached")]
}

account_withdrawal_flow = ael.Flow("account_withdrawal_flow") {
    title = "Account deletion and pseudonymization"
    mode = "pipeline"
    statement = "Authenticated non-anonymous user deletion maps prior votes to pseudo_users before removing auth.users."
    trigger = ref.component("auth_web").operation("delete_account")
    steps = [
        ael.Step(ref.component("auth_web").operation("delete_account")) {
            action = "Verifies non-anonymous session and invokes Supabase delete-user Edge Function."
        },
        ael.Step(ref.component("delete_user_fn").operation("delete_authenticated_user")) {
            action = "Inserts pseudo_users row, tags coins_prod and coins_dev, and deletes the auth user."
        },
    ]
    satisfies = [ref.requirement("account_withdrawal_anonymization")]
    preserves = [ref.invariant("non_anonymous_account_deletion")]
}

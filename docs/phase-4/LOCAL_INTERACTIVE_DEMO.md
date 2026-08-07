# Local Interactive Demo

## Start

Prerequisites are Node 24, the repository's pinned pnpm, Docker, and free loopback ports 3000, 3001, and 55432.

```powershell
pnpm demo:survey-ui
```

The command refuses production mode and non-loopback database URLs. It recreates a dedicated PostgreSQL 18.3 Compose project, applies all migrations, creates runtime-random synthetic identity/session data, starts API and web on loopback, and provisions a ready published synthetic survey and active QR source through real session, authorization, CSRF, and administration APIs. It neither contacts Entra nor adds an application login bypass. The generated session token is never printed.

The command prints staff and public URLs. If Edge or Chrome is available, a disposable test-only browser profile receives the real HttpOnly session cookie through browser automation. Otherwise use an authenticated test browser context. Press Ctrl+C to stop servers and remove the container, network, volume, and disposable browser profile.

For deterministic non-interactive verification:

```powershell
pnpm demo:survey-ui smoke
```

## Manual walkthrough

1. Open the printed English staff survey URL and inspect the synthetic published survey.
2. Create a draft from the published version.
3. Edit TR/AR/EN content, question labels/options, ordering, and conditional policy.
4. Validate readiness, confirm publication, and review immutable version history.
5. Open QR Sources, create a synthetic source, bind the published version, and activate it.
6. Preview/download SVG or PNG, then open the canonical public URL.
7. Switch to Arabic and confirm RTL layout; change ratings and observe the conditional comment.
8. Confirm the Phase 4 submit button is disabled, the page says answers are not saved or sent, and no submission request occurs; then stop the process with Ctrl+C. An enabled submit action and answer persistence remain Phase 5 work.

## Phone QR demonstration

Loopback URLs cannot be opened from another phone. The owner may supply a temporary reachable HTTPS origin and restart:

```powershell
$env:PUBLIC_SURVEY_BASE_URL='https://temporary-user-supplied-host.example'
pnpm demo:survey-ui
```

The harness validates HTTPS but does not create a tunnel, contact a tunneling service, install a dependency, or persist the host. The owner is responsible for securely routing that temporary origin to the local public page; administration remains loopback-only.

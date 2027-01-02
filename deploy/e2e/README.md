# yazhi-dev on Yazhi Two: release runbook

How the site gets from `main` to `https://yazhi.dev` on Yazhi Two (the E2E
server in India), and what to do when a release goes wrong. The fleet plan is
yazhi-api `docs/operations/FLEET.md`.

## Before the first automatic deploy

Valav turns deploys on (`DEPLOY_ENABLED=true`) after every item here is done:

1. Yazhi Two is up, with yazhi-api released with `--with tls --with front`.
2. The deploy gate is installed on Yazhi Two (yazhi-api
   `docs/operations/DEPLOY_GATE.md`), with `yazhi-dev` in `/etc/yazhi-deploy/apps`
   and the CI key's `authorized_keys` line forcing the gate.
3. `/opt/yazhi-dev/.env.production` exists, mode 600, filled from `env.example`.
4. Yazhi Two trusts the forge's CA and has a pull-only registry token.
5. The repository has `E2E_HOST`, `E2E_SSH_KEY`, `E2E_KNOWN_HOSTS`,
   `REGISTRY_PULL_USER`, `REGISTRY_PULL_TOKEN`, and the variables
   `REGISTRY_HOST` and `REGISTRY_NAMESPACE`.
6. The repository variable `CI_RUNNER_LABEL` (the forge's build runner, for
   the tests and `Site image`) is set, and both forge runners are online,
   including the deploy runner with the `deploy` label, the only one
   `deploy-e2e.yml` runs on (yazhi-api `docs/operations/FORGE.md`, steps 4
   and 7).
7. On the forge, the deploy job's token can read commit statuses: run
   `deploy-e2e.yml` once by hand and check that the "Wait for green checks"
   step gets past its first request.
8. One `Site image` run on `main` is green.

## A release

`deploy-e2e.yml` runs on a push to `main` (or by hand with a full sha on
`main`). It waits for that commit's tests and image, then asks the gate for
`release yazhi-dev sha-<7>`. The gate copies `/deploy` out of that image and
runs its `release.sh`, which:

1. pulls the image, unless it is already on the server (always so for a
   rollback, which the gate runs with no registry login), and starts it;
2. if it does not become healthy within two minutes, starts the release that
   was serving again and fails the run; this holds for a rollback too;
3. records the release in `releases.log` once it is healthy, then installs the
   Caddy site and reloads the front door;
4. checks `https://yazhi.dev/api/health` through Caddy and fails the run if it
   does not answer.

## When to roll back, and how

Roll back when the run fails at step 4, or when `https://yazhi.dev` misbehaves
after a release. On Yazhi Two:

```bash
sudo /usr/local/sbin/yazhi-deploy-gate "rollback yazhi-dev"
```

or run the workflow by hand with the last good commit's full sha. Each rollback
goes one release further back (`releases.log` keeps `release` and `rollback`
lines); `deploy/e2e/release_test.sh` checks that.

## Open decisions

- **Cloudflare.** `deploy-cloudflare-pages.yml`, `wrangler.jsonc` and
  `initOpenNextCloudflareForDev()` still ship the same app to Cloudflare. Once
  Yazhi Two serves `yazhi.dev`, Valav decides whether to retire them, so that
  `/chat` traffic cannot be served from outside India by mistake.
- **Fonts.** `next build` fetches fonts from Google Fonts (`next/font/google`).
  Until they are self-hosted with `next/font/local`, the image build on the
  forge needs that outbound access.

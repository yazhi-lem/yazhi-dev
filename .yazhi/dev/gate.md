# Gate — yazhi-dev

Status: current · Verified: 2027-01-02 against `main`

Run `./check.sh` from the repo root for the unified local gate (same interface across Yazhi repos: `--quick`, `--only id,id`, `--skip id,id`, `--list-gates`, `--help`; logs in `.check/logs/`). Raw commands below.

```bash
npm ci
npm run lint
npm run build
npm run dev        # http://localhost:3000
```

Before review: check the changed route at 390 px and desktop, confirm no Tamil letter-spacing, and verify images have dimensions and alt text. If the change affects `/chat`, set `YAZHI_API_URL` locally and confirm the not-configured path still fails visibly.

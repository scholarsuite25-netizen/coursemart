# Advanced independent hosting lab — examples, not an executable production configuration
## Choose a runtime
Inspect package.json, lockfile and build/start scripts. A React SPA can use static hosting; an Express API needs a Node service; dynamic Next.js needs a suitable Node/Docker or supported platform adapter. Next.js `output: 'export'` removes server-dependent capabilities. Do not force a framework migration just to match this lesson.

| Provider | Check before selecting |
|---|---|
| Vercel | Next.js support, functions/runtime limits, Hobby non-commercial restriction |
| Netlify | Next.js adapter/features, functions, plan |
| Render/Railway | Node service runtime, build/start, persistent storage and billing |
| Cloudflare | Static Pages or compatible Workers/OpenNext adapter; check unsupported Node APIs |
| cPanel host | Actual Node.js app support, version, process manager, environment variables, reverse proxy |
| Hostinger / DigitalOcean / Hetzner / Contabo | VPS OS, resource sizing, region, cost, snapshots, support |
| Coolify / Dokploy | Self-hosted control plane; Docker and security requirements, admin access, backups |

## Illustrative Node/Next.js runtime
Use an approved server, a non-root service account and supported Node LTS version. `npm ci`, `npm run build`, `npm run start` (only if the manifest defines those scripts). For Next.js use a compatible `next start` or documented standalone entry. Do not run development server in production. Supervise with systemd/PM2 or Docker Compose. Store secrets separately; use a private bind address behind Nginx or Traefik. Configure TLS, firewall, rate limits and health checks.

### Container template (Next.js standalone only)
Set `output: 'standalone'` in the actual Next config after reviewing framework requirements. Adapt for npm lockfile and an existing public directory. Build locally only after approval. Example, not run:
```dockerfile
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
FROM node:22-bookworm-slim AS run
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node","server.js"]
```
Use .dockerignore for credentials, .git, node_modules, generated build outputs and private data; inspect resulting image for secrets. For Compose, map only `127.0.0.1:3000:3000`, set restart policy, env file with restricted permissions, and health checks; do not expose database/admin ports. Reverse proxy with Nginx `proxy_pass http://127.0.0.1:3000;` inside a TLS server block, or equivalent Traefik router. Configure forwarded headers, limits and timeouts; validate config and certificate before cutover.

## DNS exercise (fictional values only)
Use `store.example.test` and record existing records. A/AAAA: host-provided IP; CNAME: host-provided target; TXT: verification; MX: preserve mail routing. Copy exact values from host; verify authoritative DNS and HTTPS. Cloudflare Full (strict) requires a valid origin certificate. Do not change real records in this lab. Keep rollback record set and original deployment.

## Migration/runbook
Record versions, backup database, storage and secrets separately; test restore; rehearse staging build and migrations; check old/new schema compatibility; run smoke tests; verify monitoring and rollback target. Set up tenant/subdomain separation and private backups. Never assume a code rollback reverses schema changes. Compare RPO/RTO and storage/egress costs.

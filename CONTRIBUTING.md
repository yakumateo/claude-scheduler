# Contributing to Claude Scheduler

Thank you for your interest in contributing! This guide covers everything you need to get started.

## Code of Conduct

Be kind and constructive. We follow the [Contributor Covenant](https://www.contributor-covenant.org/).

## How to contribute

### Reporting bugs

Open an issue with:
- A clear title and description
- Steps to reproduce
- Expected vs actual behavior
- Your environment (OS, Node version, Docker version)

### Suggesting features

Open an issue with the `enhancement` label. Describe the use case, not just the feature — it helps us understand the problem you're solving.

### Submitting a Pull Request

1. **Fork** the repository and create your branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the dev environment**:
   ```bash
   docker compose up -d redis
   npm run dev
   ```

4. **Write your code** — make sure to:
   - Add or update tests for your changes
   - Update documentation if you're changing behavior
   - Follow the existing code style (TypeScript strict mode, no `any`)

5. **Run the checks**:
   ```bash
   npm run lint
   npm run typecheck
   npm run test
   ```

6. **Commit** using [Conventional Commits](https://www.conventionalcommits.org/):
   ```
   feat: add Slack delivery channel
   fix: retry logic not triggering on 429
   docs: update API reference for /jobs endpoint
   chore: bump Anthropic SDK to 0.40
   ```

7. **Push** and open a Pull Request against `main`.

## Project structure

```
apps/web         Next.js frontend — UI components, pages, API client
apps/api         Fastify backend — routes, workers, services, DB
packages/shared  Shared Zod schemas and TypeScript types
docs/            Architecture docs and ADRs
```

## Adding a new delivery channel

The delivery system is pluggable. To add a new channel (e.g. Slack):

1. Create `apps/api/src/services/delivery/slack.service.ts`
2. Implement the `DeliveryChannel` interface from `packages/shared`
3. Add the channel to the job schema in `packages/shared/src/schemas/job.ts`
4. Register it in the worker: `apps/api/src/workers/claude.worker.ts`
5. Add the relevant UI in `apps/web/app/dashboard/components/DeliverySelector.tsx`
6. Update `.env.example` with any new environment variables

## Environment variables

All required variables are documented in `.env.example`. Never commit secrets.

## Questions?

Open a [Discussion](https://github.com/YOUR_USERNAME/claude-scheduler/discussions) — happy to help.

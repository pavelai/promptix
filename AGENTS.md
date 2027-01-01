# Project Guidelines

## Package Manager
- Always use **npm** (`package-lock.json`) for installing packages and running scripts.
- Do **not** use Bun (`bun install`, `bun add`, `bun run`, etc.) and do **not** commit or leave `bun.lock` / `bun.lockb` in the repository.
- After modifying `package.json` dependencies, run `npm install` so `package-lock.json` stays in sync for `npm ci` in CI/CD.

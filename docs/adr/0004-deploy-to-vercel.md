# Deploy to Vercel

We chose Vercel as the eventual deployment target: it's the first-party host for Next.js (zero-config builds, free tier, no server to manage), which fits a solo learning project with no infrastructure requirements of its own. Deployment is deferred until the core filter-and-suggest loop works locally — this ADR just fixes the target so we don't reconsider hosting later without cause.

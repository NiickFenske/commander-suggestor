# Proxy Scryfall calls through a Next.js Route Handler instead of calling directly from the client

Scryfall's API is CORS-enabled and would work fine called directly from client components, so a future reader might wonder why there's a Route Handler in between. We added it deliberately: partly to practice Next.js's Route Handler pattern (a learning goal for this project — see ADR-0002), and partly because it gives us a seam to add server-side caching or rate-limit handling against Scryfall later without a client-side rewrite.

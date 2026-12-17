# facilities-front-end

Responsive Next.js application for browsing and filtering Arizona assisted
living facilities from the facilities API.

## Run locally

```powershell
# Requires Node.js 22 or newer.
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

The application proxies `/api/facilities` to the server-side
`FACILITIES_API_URL`, avoiding browser CORS requirements. The included default
points to the deployed facilities API.

For owner sign-in, set `COGNITO_USER_POOL_ID` and `COGNITO_CLIENT_ID` in
`.env.local`. These public Cognito identifiers are returned by
`/api/auth/config` at runtime, so the same frontend image can be promoted
between environments. Owners can create an email/password account, verify their
email, request access by facility license number, and edit an approved listing.
Google SSO is not enabled until its OAuth client credentials are configured.

## Commands

```powershell
npm run typecheck
npm run lint
npm run build
```

The public directory displays owner-reported open-bed counts and the last
owner-update time. Owner sign-in is available at `/owner/login`; the owner
listing editor is at `/owner`.

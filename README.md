# VillagePulse

**Rural Development Intelligence & Community Reporting**

VillagePulse is a React web application prototype for collecting village development indicators and citizen-reported issues. It brings survey entry, issue tracking, area summaries, and intervention planning into one interface, with Supabase integration for authentication and data services.

> **Prototype notice:** Several screens use bundled sample records. Do not treat the sample data or the current access policies as production-ready records or controls.

## Problem and objectives

Rural development indicators and reports about local service issues can be difficult to compare when they are collected in separate workflows. VillagePulse aims to make those workflows easier to view together and to support evidence-informed planning.

The project is intended to:

- Organize village survey data across common development sectors.
- Give residents a way to report and follow community issues.
- Help planning users compare indicators, review trends, and explore possible interventions.

## Features

- A six-sector Rural Development Index (RDI) covering water, roads, healthcare, sanitation, education, and infrastructure.
- Survey entry, village development summaries, comparisons, and a dashboard.
- Citizen issue reporting, issue management, status timelines, and a community map.
- Reports and insights, data management, an intervention lab, settings, and FAQs.
- Supabase email/password sign-in, registration, and password recovery.
- Supabase query hooks for surveys and issues, including realtime subscriptions; issue photos use Supabase Storage.
- A standalone C++17 engine for weighted RDI analysis, geospatial clustering, intervention simulation, and issue prioritization.

Some dashboard, map, comparison, reporting, and intervention screens can display records from `src/lib/sampleData.ts`. The app uses sample records when live records are unavailable or the screen is in its sample-data mode. Verify the source shown in each view before using its figures for decisions.

## Technology

- React 19, TypeScript, and Vite
- React Router and TanStack Query
- Supabase Auth, Postgres, Storage, and Realtime
- Tailwind CSS, Radix UI, and Framer Motion
- Recharts and Leaflet / React Leaflet

## Architecture

The web application is a client-rendered single-page app. `src/main.tsx` sets up the router, query client, and authentication provider. Routes and authenticated layout are defined in `src/App.tsx`. `src/contexts/AuthContext.tsx` manages the Supabase session and profile; `src/lib/queries.ts` contains data hooks and realtime subscriptions. The web RDI calculation and validation helpers live in `src/lib/rdi.ts`. `supabase-schema.sql` defines the Supabase tables, row-level security policies, storage bucket, and realtime publication used by the app.

`cpp/` contains a separate command-line C++17 analytics engine. It is not currently compiled to or called from the browser application.

## Requirements

- Node.js `^20.19.0` or `>=22.12.0`
- npm
- A Supabase project for authentication and live data features

## Local setup

1. Clone the repository and enter its directory.
2. Install the locked dependencies:

   ```sh
   npm ci
   ```

3. Copy `.env.example` to `.env` (PowerShell: `Copy-Item .env.example .env`).
4. Set the Supabase project URL and public anon key in `.env`:

   ```dotenv
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

   These `VITE_` values are included in the browser bundle. Use only the Supabase anon/public key here; **never** put a service-role key, database password, or other server secret in a Vite environment variable.

5. In the Supabase SQL Editor, review and run `supabase-schema.sql` against your project. It creates the application tables and policies, the `issue-photos` bucket, and realtime publication entries.
6. Configure the Supabase Auth redirect URLs for your local and deployed app origins.
7. Start the development server:

   ```sh
   npm run dev
   ```

The Supabase client requires both environment variables at startup. Copying `.env.example` alone is not enough; replace its placeholder values before running the app.

## Development commands

```sh
npm run dev      # Start the Vite development server
npm run lint     # Run oxlint
npm run build    # Type-check and create the production bundle in dist/
npm run preview  # Preview the production bundle locally
```

Build and run the standalone C++ engine from the `cpp/` directory:

```sh
g++ -std=c++17 -O2 -Wall -Wextra main.cpp rdi_engine.cpp geo_cluster.cpp intervention_sim.cpp -o villagepulse_engine
./villagepulse_engine
```

The CLI runs its built-in assertion checks before printing a sample analysis. A CMake build is also available with `cmake -S cpp -B build` followed by `cmake --build build`.

## Deployment

The repository includes SPA rewrites for Vercel (`vercel.json`) and Netlify (`netlify.toml`). Build with `npm run build`, publish `dist/`, and configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the hosting provider's environment settings. Configure matching Supabase Auth redirect URLs for the deployed origin.

## Project structure

```text
public/                  Static icons and image assets
src/
  components/            Shared brand, layout, motion, and UI components
  contexts/              Authentication context
  data/                  FAQ content
  lib/                   Supabase client, queries, types, RDI logic, sample data
  pages/                 Application screens
  App.tsx                 Routes and protected-route handling
  main.tsx                React app providers and entry point
cpp/                     Standalone C++17 analytics engine and CLI checks
supabase-schema.sql       Supabase database, policies, storage, and realtime setup
```

## Limitations and production considerations

- This is a prototype, not a production service. Several screens use bundled sample data, and not every view should be assumed to reflect live Supabase records.
- The supplied schema allows anonymous issue submissions and public reads of issues and their timelines; it also configures public insert/select access for the `issue-photos` bucket. Review and narrow these policies, privacy requirements, data retention, and abuse protections before using real or personally identifying information.
- Registration currently creates citizen profiles. Review role assignment and operational access controls before using the officer workflows with real users.
- No JavaScript automated test script or `LICENSE` file is included. The C++ CLI includes assertion checks; add broader automated tests and choose a license before treating the repository as a maintained public product.
- The community map uses OpenStreetMap tiles and may send village/district names to Nominatim to estimate locations for reports without GPS. Such markers are explicitly approximate; review provider terms and privacy requirements before production use.

## Possible next steps

- Add automated tests for RDI calculations, data access, and key user flows.
- Make demo-data mode explicit and distinguish it clearly from live data throughout the app.
- Review authorization, privacy, upload validation, and operational monitoring for a production deployment.
- Document and automate schema migrations and deployment checks.

## Acknowledgements and licensing

Dependencies are listed in `package.json`. The supplied project does not include attribution details for the bundled image assets; add attribution where required by their sources. No license has been specified, so add a `LICENSE` file before granting reuse or distribution rights.

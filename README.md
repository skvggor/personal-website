# Personal Website

Personal website with a Japanese constructivist poster aesthetic — おまかせ (omakase).

![Marcos Lima — skvggor.dev — おまかせ](./public/og-image.png)

## Tech Stack

- Next.js 16 with App Router
- React 19
- Tailwind CSS 4
- TypeScript 7
- Motion (Framer Motion)
- Phosphor Icons
- Biome (linting/formatting)
- Vitest 5 (unit and component tests with jsdom and coverage)
- SonarQube (quality gate in a throwaway Docker container)
- GitHub Actions (quality checks and deployment)

## Features

- Six Japanese-inspired color themes (Terracotta, Sumi, Matcha, Washi, Ai, Sakura)
- i18n support (EN / PT-BR) with browser auto-detection
- CSS entrance animations (SSR-safe, no JS on load)
- Proportional scaling from mobile to 4K
- Live status, Strava and Last.fm integrations
- SEO metadata, JSON-LD structured data, sitemap

## Development

### Prerequisites

- Node.js 26+
- npm (the project ships a `package-lock.json`)
- [mise](https://mise.jdx.dev/) recommended for version management — the pinned Node version lives in `.mise.toml`
- Docker, only for the SonarQube quality gate

### Setup

1. Clone the repository
2. Install dependencies:

```bash
npm install
```

3. Configure environment variables (optional):

```bash
cp .env.example .env
```

## Environment Variables

| Variable              | Description                                      | Required |
| --------------------- | ------------------------------------------------ | -------- |
| `APP_ENV`             | Environment mode (`development` or `production`) | No       |
| `SITE_DOMAIN`         | Custom domain name displayed in header           | No       |
| `URL_STRAVA_API_DEV`  | Strava API URL for development                   | No       |
| `URL_STRAVA_API_PROD` | Strava API URL for production                    | No       |
| `URL_LASTFM_API_DEV`  | Last.fm API URL for development                  | No       |
| `URL_LASTFM_API_PROD` | Last.fm API URL for production                   | No       |
| `URL_STATUS_API_DEV`  | Status API URL for development                   | No       |
| `URL_STATUS_API_PROD` | Status API URL for production                    | No       |

### Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Quality Checks

```bash
npm run lint           # Biome lint and formatting
npm run type-check     # TypeScript
npm run test:coverage  # Vitest with 80% thresholds
npm run build          # Production build
npm run sonar          # SonarQube quality gate (needs Docker)
```

`npm run sonar` starts a disposable SonarQube container on `127.0.0.1:9001`,
assigns the **Sonar way comprehensive** quality profile, runs the scanner and
removes the container at the end. The gate applies to the whole repository and
fails on any bug, vulnerability, code smell or duplicated line, and on
coverage below 80%. The same checks run in GitHub Actions on every pull request
and on pushes to `develop` or `main`; production deployment waits for them.

Useful environment variables:

| Variable           | Default | Description                                                      |
| ------------------ | ------- | ---------------------------------------------------------------- |
| `SONAR_PORT`       | `9001`  | Local port for the disposable SonarQube instance                 |
| `SONAR_KEEP_ALIVE` | unset   | Set to `1` to keep the container for inspection at `admin:admin` |

## Production

### Without Docker

```bash
npm run build
npm run start
```

### With Docker

```bash
docker build -t personal-website .
```

#### Using Docker Compose

1. Copy the example file:

```bash
cp compose.yml.example compose.yml
```

2. Edit `compose.yml` with your domains and settings
3. Create Caddy network (if not exists):

```bash
docker network create caddy_net
```

4. Start containers:

```bash
docker compose up -d
```

## Project Structure

```
.
├── app/          # App Router (Next.js)
├── components/   # React components
├── content/      # Markdown content (announcements)
├── lib/          # Utilities and i18n
└── public/       # Static files
```

## Available Scripts

- `dev` — Development server with Turbopack
- `build` — Production build with type checking
- `start` — Production server
- `type-check` — TypeScript checking
- `lint` — Linting and formatting with Biome
- `test` — Run the test suite once
- `test:watch` — Run tests in watch mode
- `test:coverage` — Run tests with coverage (80% thresholds)
- `sonar` — Run the SonarQube quality gate in a disposable Docker container
- `update-screenshot` — Rebuild the OG/screenshot via Docker

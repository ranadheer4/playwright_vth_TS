# FlexOS Playwright Tests

A comprehensive end-to-end testing suite for the FlexOS application using Playwright.

## Features

- **Multi-environment support** (Dev, Test)
- **Multi-role testing** (Super Admin, AMF, AMS)
- **API and UI testing**
- **Authentication state management** (storageState for UI, API tokens for API)
- **Page Object Model pattern**
- **Factory pattern for test data**

## Prerequisites

- Node.js (v16 or higher)
- npm
- Git

## Installation

1. **Clone the repository**
   ```bash
   git clone git@github.com:Vitawerks/flexos_playwright_tests.git
   cd flexos_playwright_tests
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Install Playwright browsers**
   ```bash
   npx playwright install
   ```

4. **Set up environment credentials**
   ```bash
   cp .env.example .env
   ```
   Open `.env` and fill in the real credentials for each role. This file is git-ignored and never committed.

## Project Structure

```
flexos_playwright_tests/
├── api/                              # API payload factories
│   └── employeeFactory.ts            # Employee create/update payloads & negative test cases
├── tests/
│   ├── api/                          # API test suites
│   │   └── employeeApi.spec.ts
│   ├── e2e/                          # End-to-end UI tests
│   │   ├── login/
│   │   │   ├── superAdminLogin/
│   │   │   │   └── login.loggedin.spec.ts
│   │   │   └── teamMemberLogin/
│   │   │       └── role.dashboard.spec.ts
│   │   └── superAdmin/
│   │       └── teamMembers.loggedin.spec.ts
│   ├── regression/                   # Regression UI tests
│   │   └── superAdmin/
│   │       └── staffStatusLifecycle.loggedin.spec.ts
│   ├── data/
│   │   └── testData.ts               # Centralized test data & faker helpers
│   ├── util/
│   │   ├── index.ts                  # Environment config, roles, credentials, base URLs
│   │   ├── common.ts                 # Shared utilities & API validation helpers
│   │   ├── apiClient.ts              # Authenticated API context factory
│   │   ├── token.ts                  # Token management utilities
│   │   └── logger.ts                 # Pino logger setup
│   └── global.setup.ts               # Runs before all tests: saves browser sessions & API tokens
├── page-objects/                     # Page Object Models
│   ├── LoginPage.ts
│   └── EmployeeManagementPage.ts
├── playwright.config.ts              # Playwright configuration
├── tsconfig.json
├── package.json                      # npm scripts & dependencies
├── .env                              # Local credentials (git-ignored, never committed)
└── .env.example                      # Template showing required environment variables
```

## File Naming Conventions

- `*.loggedin.spec.ts` — UI tests that rely on a stored browser session (storageState). These skip the login step and go directly to the feature under test.
- `*.spec.ts` — tests that manage their own session (e.g. login tests, API tests).
- Factory files must include `Factory` in the name (e.g. `employeeFactory.ts`).
- API spec files follow `{module}Api.spec.ts` (e.g. `employeeApi.spec.ts`).

## Running Tests

All commands below have `test:` (test env) and `dev:` (dev env) variants unless noted.

### Run all tests
```bash
npm run test        # test environment
npm run dev         # dev environment
```

### Run by role
```bash
npm run test:superadmin     # Super Admin e2e + regression
npm run test:amf            # AMF e2e + regression
npm run test:ams            # AMS e2e + regression
```

### Run by test type
```bash
npm run test:api            # API tests only
npm run test:e2e            # E2E tests only
npm run test:regression     # Regression tests only
npm run test:login          # Login tests only
```

### Run in headed mode
```bash
npm run test:headed                 # all tests
npm run test:superadmin:headed
npm run test:e2e:headed
npm run test:regression:headed
npm run test:login:headed
```

### Run a specific file
```bash
ENV=test npx playwright test tests/api/employeeApi.spec.ts --project="api tests"
ENV=test npx playwright test tests/e2e/login/superAdminLogin/login.loggedin.spec.ts --project="e2e login"
```

### List all available tests
```bash
npm run test:list
```

## Test Projects

| Project | Description | testMatch |
|---------|-------------|-----------|
| `setup` | Global auth setup (runs before all) | `global.setup.ts` |
| `api tests` | API endpoint tests | `tests/api/**/*.spec.ts` |
| `regression super admin` | Super Admin regression tests | `tests/regression/superAdmin*/**/*.loggedin.spec.ts` |
| `regression AMF` | AMF regression tests | `tests/regression/amf*/*.loggedin.spec.ts` |
| `regression AMS` | AMS regression tests | `tests/regression/ams*/*.loggedin.spec.ts` |
| `regression facility` | Facility regression tests (no tests yet) | `tests/regression/facility/**/*.loggedin.spec.ts` |
| `e2e super admin` | Super Admin E2E tests | `tests/e2e/superAdmin/**/*.loggedin.spec.ts` |
| `e2e AMF` | AMF E2E tests | `tests/e2e/amf*/*.loggedin.spec.ts` |
| `e2e AMS` | AMS E2E tests | `tests/e2e/ams*/*.loggedin.spec.ts` |
| `e2e login` | Login E2E tests | `tests/e2e/login/**/*.spec.ts` |

## Authentication

Global setup (`tests/global.setup.ts`) runs automatically before any test and saves:

To refresh auth manually without running tests:
```bash
npm run setup:test   # test environment
npm run setup:dev    # dev environment
```


- **Browser sessions** (via `storageState`) for Super Admin, AMF, AMS → `playwright/.auth/*.json`
- **API tokens** for Super Admin, AMF, AMS → `playwright/.auth/*.apiToken.json`

UI tests (`.loggedin.spec.ts`) use the stored browser session — no login step needed in the test itself.
API tests use the stored API token via `tests/util/apiClient.ts`.
Login tests (`e2e login`) deliberately do **not** use stored sessions — they test the actual login flow.

### Auth files in `playwright/.auth/`

| File | Used by |
|------|---------|
| `{env}.superAdmin.json` | Super Admin UI tests |
| `{env}.amf.json` | AMF UI tests |
| `{env}.ams.json` | AMS UI tests |
| `{env}.apiToken.json` | Super Admin API tests |
| `{env}.amf.apiToken.json` | AMF API tests |
| `{env}.ams.apiToken.json` | AMS API tests |

### CI/CD

In GitHub Actions, credentials are injected as environment variables from GitHub Secrets — no `.env` file needed. The same `process.env.*` code works in both local and CI.

## Environment Configuration

| Setting | Dev | Test |
|---------|-----|------|
| Web URL | `https://admin.dev.vitawerks.com` | `https://admin.test.vitawerks.com` |
| API URL | `https://dev.api.vitawerks.com` | `https://test.api.vitawerks.com` |

Set the environment via `ENV=dev` or `ENV=test`. Defaults to `dev` if not set.

## API Automation Design

- **Factory pattern** — `api/` directory holds payload factories. Files must include `Factory` in the name (e.g., `employeeFactory.ts`). Spec files follow `{module}Api.spec.ts`.
- **Test independence** — each test creates its own data, enabling parallel execution.
- **Separation of concerns** — factories generate data, specs execute tests, `tests/util/common.ts` holds shared validation helpers.

## Reports & Debugging

```bash
npm run report          # open HTML report
npm run report:open     # open on 0.0.0.0 (useful for CI)
npm run trace           # open Playwright trace viewer

npx playwright test --debug     # step-through debugger
npx playwright test --trace on  # record traces
npx playwright codegen          # record new tests via browser
```

## Dependencies

| Package | Purpose |
|---------|---------|
| `@playwright/test` | Testing framework |
| `@faker-js/faker` | Test data generation |
| `ts-pattern` | Pattern matching for environment routing |
| `pino` | Structured logging |
| `dotenv` | Load `.env` credentials locally |

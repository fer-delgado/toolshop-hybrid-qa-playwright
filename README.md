# Toolshop Hybrid QA Automation Framework (Playwright + TypeScript + CI/CD)

[![CI - Quality Gate & Smoke Tests](https://github.com/fer-delgado/toolshop-hybrid-qa-playwright/actions/workflows/ci-quality-and-smoke.yml/badge.svg)](https://github.com/fer-delgado/toolshop-hybrid-qa-playwright/actions/workflows/ci-quality-and-smoke.yml)
[![CD - Cross-Browser Matrix & Pages Report](https://github.com/fer-delgado/toolshop-hybrid-qa-playwright/actions/workflows/cd-cross-browser-pages.yml/badge.svg)](https://github.com/fer-delgado/toolshop-hybrid-qa-playwright/actions/workflows/cd-cross-browser-pages.yml)
![Playwright](https://img.shields.io/badge/Playwright-E2E%20%7C%20API%20%7C%20Mocking-2EAD33?logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![ESLint](https://img.shields.io/badge/ESLint-Playwright%20Plugin-4B32C3?logo=eslint&logoColor=white)
![axe-core](https://img.shields.io/badge/Accessibility-WCAG%202.1%20AA-005A9C)

Framework moderno de automatización de pruebas **híbridas (UI + API + Network Mocking + Accesibilidad)** construido con **Playwright** y **TypeScript**, aplicando patrones reales de arquitectura QA y un pipeline **CI/CD cross-browser** con consolidación de reportes (`playwright merge-reports`) y publicación en **GitHub Pages** contra [Practice Software Testing (Toolshop)](https://practicesoftwaretesting.com).

> **Reporte HTML publicado (tras ejecutar el workflow CD):** [https://fer-delgado.github.io/toolshop-hybrid-qa-playwright/](https://fer-delgado.github.io/toolshop-hybrid-qa-playwright/)

---

## 🎯 Qué demuestra este proyecto

- **Page Object Model (POM) + Custom Fixtures (Inyección de Dependencias):** Los selectores y acciones viven en `src/pages/`, las aserciones de negocio en `*.spec.ts` y las dependencias (`catalogPage`, `productPage`, `cartPage`, `apiClient`) se inyectan desde [`src/fixtures/test.fixtures.ts`](src/fixtures/test.fixtures.ts) con *teardown* automático (`apiContext.dispose()`).
- **Autenticación eficiente con `storageState`:** Proyecto `setup` que inicia sesión **una sola vez**, guarda el estado (`cookies` + `localStorage['auth-token']`) en disco y lo reutiliza en los proyectos `chromium`, `firefox` y `webkit`. Incluye ejemplo explícito de cómo sobrescribir la sesión para pruebas sin autenticación.
- **Testing híbrido UI + API:**
  - *Seeding* de carrito vía API (`POST /carts` + `POST /carts/{id}`) e inyección directa en `sessionStorage` con `page.addInitScript()`.
  - Validación de **paridad de precios** usando la API real como *single source of truth*.
  - Registro dinámico de usuarios por API (`POST /users/register` + `POST /users/login` + inyección JWT) para aislar tests y evitar dependencia de cuentas demo compartidas.
  - *Teardown* idempotente en `try/finally` (`DELETE /carts/{id}`).
- **Network Mocking determinístico (`page.route()`):** Interceptación mediante predicados de `URL` para probar *data stubbing*, estados vacíos (`data: []`) y resiliencia ante errores `500` del backend.
- **Accesibilidad automatizada (`@axe-core/playwright`):** Escaneos WCAG 2.1 AA con **Baseline Regression Gate** (documenta bugs reales del entorno externo mediante `testInfo.annotations` + adjuntos JSON y bloquea cualquier *nueva* regresión).
- **Quality Gate estático + Entorno efímero Docker + CI/CD Cross-Browser:**
  - `tsc --noEmit` + `eslint .` (`eslint-plugin-playwright`) antes de levantar Docker o navegadores.
  - **Composite Action reutilizable** (`.github/actions/start-toolshop`) que levanta el stack oficial de Toolshop (Angular + Laravel API + MariaDB) en Docker dentro de GitHub Actions — **cero Cloudflare, cero cuentas compartidas y 100% determinista**.
  - Matriz paralela en **Chromium, Firefox y WebKit** emitiendo reportes `blob`.
  - Consolidación en **un único reporte HTML** con `playwright merge-reports` y despliegue automático a **GitHub Pages**.

---

## 🏗️ Estructura del Proyecto

```text
├── .github/
│   ├── actions/start-toolshop/
│   │   └── action.yml                  # Composite Action: levanta Toolshop efímero en Docker (CI)
│   └── workflows/
│       ├── ci-quality-and-smoke.yml    # PR / push a main: Quality Gate + Docker + @smoke
│       └── cd-cross-browser-pages.yml  # Nightly / manual: Docker + Matrix + merge-reports + Pages
├── src/
│   ├── api/
│   │   └── ToolshopApiClient.ts        # Cliente HTTP tipado (seeding, registro, auth y teardown)
│   ├── fixtures/
│   │   └── test.fixtures.ts            # Custom Fixtures con inyección de dependencias y dispose()
│   └── pages/
│       ├── CartPage.ts                 # Page Object de /checkout
│       ├── CatalogPage.ts              # Page Object de / (con sincronización waitForResponse)
│       ├── LoginPage.ts                # Page Object de /auth/login
│       └── ProductPage.ts              # Page Object de /product/:id
├── tests/
│   ├── setup/
│   │   └── auth.setup.ts               # Login único y generación de playwright/.auth/customer.json
│   ├── e2e/
│   │   ├── auth-state.spec.ts          # Reutilización y override de storageState
│   │   ├── catalog-cart.spec.ts        # Flujo UI con POM + Custom Fixtures
│   │   └── hybrid-cart.spec.ts         # Seeding API, paridad de precios y usuario dinámico JWT
│   ├── mocking/
│   │   └── catalog-mock.spec.ts        # Stubbing, empty state y error 500 con page.route()
│   └── a11y/
│       └── accessibility.spec.ts       # Auditorías WCAG 2.1 AA con baseline regression gate
├── .env.example                        # Plantilla pública de variables de entorno
├── eslint.config.mjs                   # Flat config ESLint 9 + typescript-eslint + playwright plugin
├── playwright.config.ts                # Config local/CI, data-test y proyectos cross-browser
├── tsconfig.json                       # TypeScript estricto con path aliases (@pages, @api, @fixtures)
└── package.json
```

---

## ⚡ Flujo de CI/CD

```mermaid
flowchart LR
    PR["PR / Push a main"] --> QG1["Stage 1: Typecheck & ESLint"]
    QG1 -->|"OK"| Smoke["Stage 2: @smoke (Chromium)"]
    Smoke --> Report1["Anotaciones PR + HTML Artifact"]

    Nightly["Schedule Nocturno / Manual"] --> QG2["Stage 1: Typecheck & ESLint"]
    QG2 --> Cr["Stage 2: Chromium (blob)"]
    QG2 --> Ff["Stage 2: Firefox (blob)"]
    QG2 --> Wk["Stage 2: WebKit (blob)"]
    Cr --> Merge["Stage 3: playwright merge-reports"]
    Ff --> Merge
    Wk --> Merge
    Merge --> Pages["Stage 4: Deploy a GitHub Pages"]
```

> **Nota sobre optimización de navegadores:** cada runner de la matriz ejecuta `npx playwright install --with-deps ${{ matrix.browser }}` para instalar únicamente su navegador y evitar desajustes de versión al actualizar `@playwright/test`.

---

## ♿ Hallazgos reales de accesibilidad (Baseline)

Durante las auditorías con `axe-core` sobre **Toolshop v2.5** (aplicación demo externa de terceros) se detectaron violaciones reales que quedaron registradas en [`tests/a11y/accessibility.spec.ts`](tests/a11y/accessibility.spec.ts) como *baseline* para detectar nuevas regresiones:

| Página | Regla `axe-core` | Impacto | Detalle |
| :--- | :--- | :--- | :--- |
| `/` y `/auth/login` | `label-content-name-mismatch` | `serious` | El botón `#language` muestra `"EN"` pero su `aria-label` es `"Select language"`. |
| `/` | `list` | `serious` | Un `<ul>` en filtros de categorías contiene directamente `<fieldset>` en vez de `<li>`. |
| `/auth/login` | `button-name` | `critical` | El botón para mostrar/ocultar contraseña no posee texto ni `aria-label`. |

Cada ejecución adjunta el reporte JSON completo (`a11y-report-*.json`) dentro del reporte HTML de Playwright.

---

## 🛠️ Cómo ejecutarlo en local (Quick Start)

### Prerrequisitos
- Node.js 20 o superior (CI usa Node 22)
- npm

### Pasos

1. **Clona el repositorio e instala dependencias:**
   ```bash
   git clone https://github.com/fer-delgado/toolshop-hybrid-qa-playwright.git
   cd toolshop-hybrid-qa-playwright
   npm ci
   npx playwright install chromium
   ```
   *(Para correr en los 3 navegadores: `npx playwright install`)*

2. **Configura variables de entorno locales:**
   ```bash
   cp .env.example .env
   ```
   Contenido por defecto de `.env`:
   ```env
   BASE_URL=https://practicesoftwaretesting.com
   API_BASE_URL=https://api.practicesoftwaretesting.com
   TEST_USER_EMAIL=customer2@practicesoftwaretesting.com
   TEST_USER_PASSWORD=welcome01
   ```
   > **Nota:** en entornos públicos compartidos las cuentas demo pueden ser modificadas por otros usuarios; por eso los tests híbridos en `hybrid-cart.spec.ts` muestran cómo registrar un usuario aislado vía API.

3. **Ejecuta las validaciones y suites:**
   ```bash
   # Quality Gate estático
   npm run typecheck
   npm run lint

   # Suites por categoría
   npm run test:smoke       # Solo tests @smoke
   npm run test:e2e         # storageState + POM + Híbridos UI/API
   npm run test:mocking     # Network mocking con page.route()
   npm run test:a11y        # Auditorías WCAG 2.1 AA

   # Toda la suite (cross-browser) o solo Chromium
   npm test
   npx playwright test --project=chromium

   # Abrir reporte HTML / modo interactivo
   npm run report
   npm run test:ui
   ```

---

## 🍴 Cómo ejecutarlo en tu propio Fork (GitHub Actions)

Al hacer **Fork**, GitHub no copia los Secrets ni la configuración de Pages. Para activarlo en tu cuenta:

1. Ve a la pestaña **Actions** de tu fork y habilita los workflows.
2. Ve a **Settings → Secrets and variables → Actions → Secrets** y crea:
   - `TEST_USER_EMAIL`: `customer2@practicesoftwaretesting.com`
   - `TEST_USER_PASSWORD`: `welcome01`
3. Ve a **Settings → Pages → Build and deployment → Source** y selecciona **`GitHub Actions`**.
4. Lanza manualmente **`CD - Cross-Browser Matrix & Pages Report`** desde **Actions → Run workflow**.

---

## 👤 Autor

**Fernando Delgado** — QA Automation Engineer  
[GitHub](https://github.com/fer-delgado)

import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Baseline de bugs reales de accesibilidad detectados en Toolshop v2.5 (app demo externa).
 * Como no podemos modificar el código fuente de Toolshop, documentamos cada regla conocida
 * para que:
 *   1. Queden visibles como anotación + adjunto JSON en el reporte HTML.
 *   2. Cualquier NUEVA regresión de accesibilidad haga fallar el pipeline inmediatamente.
 */
const KNOWN_CATALOG_VIOLATIONS = [
  'label-content-name-mismatch', // #language: texto visible "EN" no incluido en aria-label "Select language"
  'list', // <ul> contiene directamente <fieldset> en filtros de categorías
];

const KNOWN_LOGIN_VIOLATIONS = [
  'button-name', // botón toggle de contraseña (.btn-outline-secondary) sin aria-label ni texto
  'label-content-name-mismatch', // mismo botón #language del header
];

test.describe('Auditorías de accesibilidad (WCAG 2.1 AA con axe-core)', () => {
  test('la página de catálogo (/) no introduce nuevas violaciones WCAG @a11y', async ({
    page,
  }, testInfo) => {
    await page.goto('/');
    await expect(page.getByTestId('product-name').first()).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    await testInfo.attach('a11y-report-catalog.json', {
      body: JSON.stringify(results.violations, null, 2),
      contentType: 'application/json',
    });

    const knownFound = results.violations.filter((v) =>
      KNOWN_CATALOG_VIOLATIONS.includes(v.id)
    );
    if (knownFound.length > 0) {
      testInfo.annotations.push({
        type: 'known-a11y-issues',
        description: knownFound.map((v) => `${v.id} (${v.impact})`).join(', '),
      });
    }

    const unexpectedViolations = results.violations
      .filter((v) => !KNOWN_CATALOG_VIOLATIONS.includes(v.id))
      .map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help }));

    expect(
      unexpectedViolations,
      `Se detectaron NUEVAS violaciones a11y en /: ${JSON.stringify(unexpectedViolations, null, 2)}`
    ).toEqual([]);
  });

  test('la página de login (/auth/login) no introduce nuevas violaciones WCAG @a11y', async ({
    browser,
  }, testInfo) => {
    const context = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await context.newPage();

    try {
      await page.goto('/auth/login');
      await expect(page.getByTestId('login-submit')).toBeVisible();

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();

      await testInfo.attach('a11y-report-login.json', {
        body: JSON.stringify(results.violations, null, 2),
        contentType: 'application/json',
      });

      const knownFound = results.violations.filter((v) =>
        KNOWN_LOGIN_VIOLATIONS.includes(v.id)
      );
      if (knownFound.length > 0) {
        testInfo.annotations.push({
          type: 'known-a11y-issues',
          description: knownFound.map((v) => `${v.id} (${v.impact})`).join(', '),
        });
      }

      const unexpectedViolations = results.violations
        .filter((v) => !KNOWN_LOGIN_VIOLATIONS.includes(v.id))
        .map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help }));

      expect(
        unexpectedViolations,
        `Se detectaron NUEVAS violaciones a11y en /auth/login: ${JSON.stringify(unexpectedViolations, null, 2)}`
      ).toEqual([]);
    } finally {
      await context.close();
    }
  });
});

import { expect, test } from '@playwright/test';
import type { WorkspacePublicOverviewDto } from '@/lib/api/dto/workspace';
import { buildPrivateOverview, buildWorkspaceRequestsResponse } from './helpers/workspaceRequests';
import { dismissCookieConsentIfPresent } from './helpers/consent';

test('@critical authenticated user can log in, create and publish a request from workspace', async ({
  page,
}) => {
  let loggedIn = false;
  let createCalls = 0;
  let publishCalls = 0;
  let createdRequestId = '';
  let submittedRequest: unknown;

  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const jsonHeaders = { 'content-type': 'application/json' };

    if (path === '/api/auth/refresh') {
      if (!loggedIn) return route.fulfill({ status: 401, json: { message: 'Unauthorized' } });
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          accessToken: 'token-refresh-1',
          expiresIn: 3600,
        }),
      });
    }

    if (path === '/api/auth/login' && route.request().method() === 'POST') {
      loggedIn = true;
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          user: {
            id: 'user-client-1',
            name: 'Test Client',
            email: 'client@test.com',
            role: 'client',
          },
          accessToken: 'token-login-1',
          expiresIn: 3600,
        }),
      });
    }

    if (path === '/api/users/me') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          id: 'user-client-1',
          name: 'Test Client',
          email: 'client@test.com',
          role: 'client',
          acceptedPrivacyPolicy: true,
          isBlocked: false,
          createdAt: '2026-03-06T08:00:00.000Z',
          updatedAt: '2026-03-06T08:00:00.000Z',
          capabilities: { canProvide: false },
          lastMode: 'client',
          clientProfile: { id: 'cp-1', status: 'complete' },
        }),
      });
    }

    if (path === '/api/catalog/service-categories') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify([
          {
            key: 'cleaning',
            sortOrder: 1,
            isActive: true,
            i18n: { de: 'Reinigung', en: 'Cleaning' },
          },
        ]),
      });
    }

    if (path === '/api/catalog/services') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify([
          {
            key: 'window-cleaning',
            categoryKey: 'cleaning',
            sortOrder: 1,
            isActive: true,
            i18n: { de: 'Fensterreinigung', en: 'Window cleaning' },
          },
        ]),
      });
    }

    if (path === '/api/catalog/cities') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify([
          {
            _id: 'berlin',
            key: 'city_berlin',
            name: 'Berlin',
            countryCode: 'DE',
            stateName: 'Berlin',
            districtName: null,
            postalCodes: ['10115'],
            isActive: true,
            sortOrder: 1,
            i18n: { de: 'Berlin', en: 'Berlin' },
          },
        ]),
      });
    }

    if (path === '/api/requests/my' && route.request().method() === 'POST') {
      createCalls += 1;
      const body = route.request().postDataJSON() as Record<string, unknown>;
      submittedRequest = body;
      createdRequestId = 'request-created-1';

      return route.fulfill({
        status: 201,
        headers: jsonHeaders,
        body: JSON.stringify({
          id: createdRequestId,
          title: body.title,
          cityId: body.cityId,
          serviceKey: body.serviceKey,
        }),
      });
    }

    if (
      path === `/api/requests/my/${createdRequestId}/publish` &&
      route.request().method() === 'POST'
    ) {
      publishCalls += 1;

      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          id: createdRequestId,
          status: 'published',
        }),
      });
    }
    if (path === '/api/requests/my' && route.request().method() === 'GET') {
      return route.fulfill({ json: [] });
    }
    if (path === '/api/presence/ping' && route.request().method() === 'POST') {
      return route.fulfill({
        status: 204,
        headers: jsonHeaders,
        body: '',
      });
    }

    if (path === '/api/workspace/requests') {
      return route.fulfill({ json: buildWorkspaceRequestsResponse() });
    }

    if (path === '/api/workspace/public') {
      const updatedAt = new Date().toISOString();
      const overview = {
        updatedAt,
        summary: { totalPublishedRequests: 0, totalActiveProviders: 0 },
        activity: { range: '30d', interval: 'day', source: 'real', data: [], updatedAt },
        cityActivity: { totalActiveCities: 0, totalActiveRequests: 0, items: [] },
        requests: { items: [], total: 0, page: 1, limit: 20 },
      } satisfies WorkspacePublicOverviewDto;
      return route.fulfill({ json: overview });
    }

    if (path === '/api/workspace/private') {
      return route.fulfill({ json: buildPrivateOverview('user-client-1') });
    }

    if (path === '/api/workspace/statistics') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify(null),
      });
    }

    console.log(`Mock not found: ${route.request().method()} ${path}`);

    return route.fulfill({
      status: 404,
      headers: jsonHeaders,
      body: JSON.stringify({ message: `Mock not found: ${path}` }),
    });
  });

  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 7);
  const schedule = encodeURIComponent(
    JSON.stringify({ mode: 'once', date: date.toISOString().slice(0, 10) }),
  );
  const nextPath = `/workspace?section=requests&scope=my&mode=create&service=window-cleaning&city=berlin&schedule=${schedule}`;

  await page.goto(`/auth/login?next=${encodeURIComponent(nextPath)}`);
  await dismissCookieConsentIfPresent(page);

  await page.locator('#email').fill('client@test.com');
  await page.locator('#password').fill('Password1!');
  await page.locator('form button[type="submit"]').first().click();

  await expect
    .poll(() => {
      const url = new URL(page.url());

      return {
        pathname: url.pathname,
        section: url.searchParams.get('section'),
        scope: url.searchParams.get('scope'),
        mode: url.searchParams.get('mode'),
      };
    })
    .toEqual({
      pathname: '/workspace',
      section: 'requests',
      scope: 'my',
      mode: 'create',
    });

  const titleInput = page.locator('input[name="title"]');

  await expect(titleInput).toBeVisible();
  await titleInput.fill('Window cleaning in apartment');

  const requestForm = page.locator('form').filter({ has: titleInput });

  await requestForm.getByLabel('Category', { exact: true }).click();
  await page.getByRole('option', { name: /Cleaning/i }).click();

  const subcategorySelect = requestForm.getByLabel('Subcategory', { exact: true });

  await expect(subcategorySelect).toBeEnabled();
  await subcategorySelect.click();
  await page.getByRole('option', { name: /Window cleaning/i }).click();

  await requestForm.locator('button[type="submit"][value="publish"]').click();

  await expect(page).toHaveURL(
    (url) =>
      url.pathname === '/workspace' &&
      url.searchParams.get('section') === 'requests' &&
      !url.searchParams.has('mode'),
  );
  expect(loggedIn).toBe(true);
  expect(submittedRequest).toMatchObject({
    title: 'Window cleaning in apartment',
    serviceKey: 'window-cleaning',
    cityId: 'berlin',
  });
  expect(createCalls).toBe(1);
  expect(publishCalls).toBe(1);
});

import { expect, test } from '@playwright/test';
import { dismissCookieConsentIfPresent } from './helpers/consent';
import {
  buildPrivateOverview,
  buildWorkspaceRequestsResponse,
  type DecisionStage,
} from './helpers/workspaceRequests';

function buildRequestDetail() {
  return {
    id: 'req-1',
    title: 'Rohr reinigen',
    description: 'Küche und Bad prüfen, Zugang ist frei.',
    price: 140,
    preferredDate: '2026-04-21T10:00:00.000Z',
    status: 'published',
    cityName: 'Berlin',
    photos: [],
  };
}

function buildOffers(stage: DecisionStage) {
  return [
    {
      id: 'offer-1',
      requestId: 'req-1',
      providerUserId: 'provider-1',
      providerDisplayName: 'Robin Service',
      status: stage === 'review_offers' ? 'sent' : 'accepted',
      amount: 150,
      message: 'Ich kann morgen zwischen 10 und 12 Uhr vorbeikommen.',
      availabilityNote: 'Morgen 10:00',
      createdAt: '2026-04-20T09:05:00.000Z',
      providerCompletedJobs: 24,
      providerRatingAvg: 4.8,
    },
  ];
}

function buildContracts(stage: DecisionStage) {
  if (stage === 'review_offers') return [];

  return [
    {
      id: 'contract-1',
      requestId: 'req-1',
      offerId: 'offer-1',
      clientId: 'client-user-1',
      status:
        stage === 'confirm_contract'
          ? 'pending'
          : stage === 'confirm_completion'
            ? 'confirmed'
            : 'completed',
      priceAmount: 150,
      priceType: 'fixed',
      priceDetails: null,
      confirmedAt: stage === 'confirm_contract' ? null : '2026-04-20T09:20:00.000Z',
      completedAt: stage === 'completed' ? '2026-04-20T10:00:00.000Z' : null,
      cancelledAt: null,
      cancelReason: null,
      createdAt: '2026-04-20T09:15:00.000Z',
      updatedAt: '2026-04-20T09:20:00.000Z',
      providerUserId: 'provider-1',
    },
  ];
}

test('@critical keeps request management inside workspace modal through decision flow', async ({
  page,
}) => {
  let stage: DecisionStage = 'review_offers';

  await page.addInitScript(() => {
    window.localStorage.setItem('dc_auth_session_hint', '1');
  });

  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const method = route.request().method();
    const jsonHeaders = { 'content-type': 'application/json' };

    if (path === '/api/auth/refresh') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({ accessToken: 'token-auth-1', expiresIn: 3600 }),
      });
    }

    if (path === '/api/users/me') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({
          id: 'client-user-1',
          name: 'Client User',
          email: 'client@test.com',
          role: 'client',
          acceptedPrivacyPolicy: true,
          isBlocked: false,
          createdAt: '2026-04-20T08:00:00.000Z',
          updatedAt: '2026-04-20T08:00:00.000Z',
          capabilities: { canProvide: false },
          lastMode: 'client',
          clientProfile: { id: 'cp-1', status: 'complete' },
        }),
      });
    }

    if (path === '/api/workspace/private') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify(buildPrivateOverview()),
      });
    }

    if (path === '/api/workspace/requests') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify(buildWorkspaceRequestsResponse(stage)),
      });
    }

    if (path === '/api/requests/my' && method === 'GET') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify([buildRequestDetail()]),
      });
    }

    if (path === '/api/requests/my/req-1' && method === 'GET') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify(buildRequestDetail()),
      });
    }

    if (path === '/api/offers/my-client' && method === 'GET') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify(buildOffers(stage)),
      });
    }

    if (path === '/api/offers/by-request/req-1' && method === 'GET') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify(buildOffers(stage)),
      });
    }

    if (path === '/api/offers/actions/offer-1/accept' && method === 'PATCH') {
      stage = 'confirm_contract';
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify({ accepted: true }),
      });
    }

    if (
      path === '/api/contracts/my' &&
      method === 'GET' &&
      url.searchParams.get('role') === 'client'
    ) {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify(buildContracts(stage)),
      });
    }

    if (path === '/api/contracts/contract-1/confirm' && method === 'POST') {
      stage = 'confirm_completion';
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify(buildContracts(stage)[0]),
      });
    }

    if (path === '/api/contracts/contract-1/complete' && method === 'POST') {
      stage = 'completed';
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify(buildContracts(stage)[0]),
      });
    }

    if (path === '/api/offers/my' && method === 'GET') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify([]),
      });
    }

    if (path === '/api/favorites' && method === 'GET') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify([]),
      });
    }

    if (path === '/api/reviews/my') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify([]),
      });
    }

    if (path === '/api/contracts/my' && method === 'GET') {
      return route.fulfill({
        status: 200,
        headers: jsonHeaders,
        body: JSON.stringify([]),
      });
    }

    return route.fulfill({
      status: 404,
      headers: jsonHeaders,
      body: JSON.stringify({ message: `Mock not found: ${path}` }),
    });
  });

  await page.goto('/workspace?period=90d&range=90d&section=requests&scope=my');
  await dismissCookieConsentIfPresent(page);

  const openRequestCard = page.getByRole('link', { name: /Open request/i }).first();
  await expect(openRequestCard).toBeVisible();
  await openRequestCard.click();

  const dialog = page.getByRole('region', { name: 'Rohr reinigen' });
  await expect(dialog).toBeVisible();
  await expect.poll(() => new URL(page.url()).pathname).toBe('/workspace');
  await expect(dialog.getByRole('heading', { name: /Angebote|Offers/i })).toBeVisible();

  await dialog.getByRole('button', { name: /Annehmen|Accept/i }).click();
  await expect(dialog.getByText(/Angenommen|Accepted/i)).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: /Vertrag bestätigen|Confirm contract/i }),
  ).toBeVisible();

  const stickyFooter = dialog.locator('.my-request-dialog__actions--sticky').first();
  await expect(stickyFooter).toBeVisible();
  await expect(
    stickyFooter.evaluate((node) => window.getComputedStyle(node).position),
  ).resolves.toBe('sticky');

  await dialog.getByRole('button', { name: /Vertrag bestätigen|Confirm contract/i }).click();
  await expect(
    dialog.getByRole('button', { name: /Abschluss bestätigen|Confirm completion/i }),
  ).toBeVisible();

  await dialog.getByRole('button', { name: /Abschluss bestätigen|Confirm completion/i }).click();
  await expect(
    dialog
      .locator('.my-request-dialog__section-subtitle')
      .filter({ hasText: /Abgeschlossen|Completed/i })
      .first(),
  ).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: /Abschluss bestätigen|Confirm completion/i }),
  ).toBeDisabled();

  await expect.poll(() => new URL(page.url()).pathname).toBe('/workspace');
  await expect(page).not.toHaveURL(/\/requests\/req-1/);
});

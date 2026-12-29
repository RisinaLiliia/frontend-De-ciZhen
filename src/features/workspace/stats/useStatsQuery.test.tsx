/** @vitest-environment happy-dom */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { useWorkspaceStatsQuery } from './useStatsQuery';

vi.mock('next/navigation', () => ({
  usePathname: () => '/workspace',
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams('section=requests&mode=create'),
}));

const fetchStatistics = vi.fn();
vi.mock('@/lib/api/workspace', () => ({
  getWorkspaceStatistics: () => fetchStatistics(),
}));

afterEach(cleanup);

it.each([
  null,
  {},
  { activity: { points: [] } },
  { activity: { points: [], totals: {}, metrics: {} } },
])(
  'keeps incomplete statistics out of the workspace view model for response %j',
  async (payload) => {
    fetchStatistics.mockResolvedValueOnce(payload);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useWorkspaceStatsQuery(), {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isError).toBe(true);
    expect(result.current.data).toBeUndefined();
  },
);

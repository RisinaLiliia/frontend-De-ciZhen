'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import type {
  WorkspacePrivateOverviewDto,
  WorkspaceStatisticsRange,
  StatisticsViewerMode,
} from '@/lib/api/dto/workspace';
import { getWorkspaceStatistics } from '@/lib/api/workspace';
import { type WorkspaceStatisticsDecisionDashboardDto } from './statisticsDecisionDashboard.contract';
import { hydrateAuthenticatedStatisticsPayload } from './statisticsAuthenticatedPayload.utils';
import { parsePageParam } from './statisticsPagination.utils';
import { workspaceStatisticsDecisionDashboardSchema } from './statisticsDecisionDashboard.schema';
import type { WorkspaceStatisticsFilters } from './statistics.model';
import { resolveWorkspaceViewerMode } from '@/features/workspace/state';

const CITY_LIST_PAGE_SIZE = 10;
const CITY_PAGE_QUERY_KEY = 'statsCityPage';

export type UseWorkspaceStatsQueryResult = {
  filters: WorkspaceStatisticsFilters;
  range: WorkspaceStatisticsRange;
  setRange: (next: WorkspaceStatisticsRange) => void;
  setCityId: (next: string | null) => void;
  setCategoryKey: (next: string | null) => void;
  cityListPage: number;
  setCityListPage: (next: number) => void;
  setViewerMode: (next: StatisticsViewerMode) => void;
  resetFilters: () => void;
  data: WorkspaceStatisticsDecisionDashboardDto | undefined;
  isLoading: boolean;
  isError: boolean;
  hasBackgroundError: boolean;
  isFetching: boolean;
  isPendingFilters: boolean;
};

function resolveRange(value: string | null): WorkspaceStatisticsRange {
  if (value === '24h' || value === '7d' || value === '30d' || value === '90d') return value;
  return '30d';
}

function resolveNullableFilter(value: string | null) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}

export function useWorkspaceStatsQuery({
  privateOverview = null,
}: {
  privateOverview?: WorkspacePrivateOverviewDto | null;
} = {}): UseWorkspaceStatsQueryResult {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPendingFilters, startTransition] = React.useTransition();

  const filters = React.useMemo<WorkspaceStatisticsFilters>(
    () => ({
      period: resolveRange(searchParams.get('range')),
      cityId: resolveNullableFilter(searchParams.get('cityId')),
      regionId: null,
      categoryKey: resolveNullableFilter(searchParams.get('categoryKey')),
      subcategoryKey: resolveNullableFilter(searchParams.get('subcategoryKey')),
      viewerMode: searchParams.get('viewerMode')
        ? resolveWorkspaceViewerMode(searchParams.get('viewerMode'))
        : null,
    }),
    [searchParams],
  );
  const cityListPage = React.useMemo(
    () => parsePageParam(searchParams.get(CITY_PAGE_QUERY_KEY)) ?? 1,
    [searchParams],
  );

  const replaceSearchParams = React.useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const current = searchParams.toString();
      const next = new URLSearchParams(current);
      mutate(next);
      const nextQuery = next.toString();
      if (nextQuery === current) return;

      startTransition(() => {
        router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
      });
    },
    [pathname, router, searchParams],
  );

  const setRange = React.useCallback((next: WorkspaceStatisticsRange) => {
    replaceSearchParams((params) => {
      params.set('range', next);
      params.delete('statsCityPage');
    });
  }, [replaceSearchParams]);

  const setCityId = React.useCallback((next: string | null) => {
    replaceSearchParams((params) => {
      if (next) {
        params.set('cityId', next);
      } else {
        params.delete('cityId');
      }
      params.delete('statsCityPage');
    });
  }, [replaceSearchParams]);

  const setCategoryKey = React.useCallback((next: string | null) => {
    replaceSearchParams((params) => {
      if (next) {
        params.set('categoryKey', next);
      } else {
        params.delete('categoryKey');
      }
      params.delete('subcategoryKey');
      params.delete('statsCityPage');
    });
  }, [replaceSearchParams]);

  const setCityListPage = React.useCallback((next: number) => {
    replaceSearchParams((params) => {
      const safeNext = Math.max(1, Math.trunc(next));
      if (safeNext <= 1) {
        params.delete(CITY_PAGE_QUERY_KEY);
      } else {
        params.set(CITY_PAGE_QUERY_KEY, String(safeNext));
      }
    });
  }, [replaceSearchParams]);

  const setViewerMode = React.useCallback((next: StatisticsViewerMode) => {
    replaceSearchParams((params) => {
      params.set('viewerMode', next);
    });
  }, [replaceSearchParams]);

  const resetFilters = React.useCallback(() => {
    replaceSearchParams((params) => {
      params.delete('cityId');
      params.delete('categoryKey');
      params.delete('subcategoryKey');
      params.delete('statsCityPage');
    });
  }, [replaceSearchParams]);

  const [lastSuccessfulData, setLastSuccessfulData] = React.useState<WorkspaceStatisticsDecisionDashboardDto | undefined>(undefined);

  const query = useQuery<WorkspaceStatisticsDecisionDashboardDto>({
    queryKey: [
      'workspace-statistics-overview',
      filters.period,
      filters.regionId,
      filters.cityId,
      filters.categoryKey,
      filters.subcategoryKey,
      cityListPage,
      CITY_LIST_PAGE_SIZE,
      filters.viewerMode ?? 'auto',
      privateOverview?.updatedAt ?? 'no-private-overview',
    ],
    queryFn: async (): Promise<WorkspaceStatisticsDecisionDashboardDto> => {
      const payload = await getWorkspaceStatistics({
        range: filters.period,
        cityId: filters.cityId,
        regionId: filters.regionId,
        categoryKey: filters.categoryKey,
        subcategoryKey: filters.subcategoryKey,
        viewerMode: filters.viewerMode,
        citiesPage: cityListPage,
        citiesLimit: CITY_LIST_PAGE_SIZE,
      });
      // The shared shell reads these sections even when statistics is not the active tab.
      if (
        !payload?.activity?.totals ||
        !payload.activity.metrics ||
        !Array.isArray(payload.activity.points) ||
        !payload.profileFunnel ||
        !Array.isArray(payload.demand?.categories) ||
        !Array.isArray(payload.demand?.cities)
      ) {
        throw new Error('Incomplete workspace statistics response');
      }
      const hydratedPayload = hydrateAuthenticatedStatisticsPayload({
        payload,
        privateOverview,
      });
      const contractPayload = {
        ...hydratedPayload,
        __source: 'bff',
      } satisfies WorkspaceStatisticsDecisionDashboardDto;
      const parsed = workspaceStatisticsDecisionDashboardSchema.safeParse(contractPayload);
      if (!parsed.success) {
        if (process.env.NODE_ENV !== 'production') {
          console.error('Workspace statistics schema mismatch', parsed.error.flatten());
        }
        return contractPayload;
      }
      return parsed.data as WorkspaceStatisticsDecisionDashboardDto;
    },
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    placeholderData: (previousData) => previousData,
  });

  React.useEffect(() => {
    if (query.data) {
      setLastSuccessfulData(query.data);
    }
  }, [query.data]);

  const resolvedData = query.data ?? lastSuccessfulData;
  const hasBackgroundError = query.isError && Boolean(resolvedData);

  return {
    filters,
    range: filters.period,
    setRange,
    setCityId,
    setCategoryKey,
    cityListPage,
    setCityListPage,
    setViewerMode,
    resetFilters,
    data: resolvedData,
    isLoading: query.isLoading,
    isError: query.isError,
    hasBackgroundError,
    isFetching: query.isFetching,
    isPendingFilters,
  };
}

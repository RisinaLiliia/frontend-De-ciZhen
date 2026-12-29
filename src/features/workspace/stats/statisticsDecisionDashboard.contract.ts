'use client';

import type {
  WorkspaceStatisticsDecisionContextDto,
  WorkspaceStatisticsExportMetaDto,
  WorkspaceStatisticsFilterOptionsDto,
  WorkspaceStatisticsSectionMetaDto,
} from '@/lib/api/dto/workspace';
import type { WorkspaceStatisticsOverviewSourceDto } from './statisticsModel.types';

export type WorkspaceStatisticsDecisionDashboardDto = WorkspaceStatisticsOverviewSourceDto & {
  decisionContext?: WorkspaceStatisticsDecisionContextDto;
  filterOptions?: WorkspaceStatisticsFilterOptionsDto & {
    services?: WorkspaceStatisticsFilterOptionsDto['services'];
  };
  sectionMeta?: WorkspaceStatisticsSectionMetaDto;
  exportMeta?: WorkspaceStatisticsExportMetaDto;
};

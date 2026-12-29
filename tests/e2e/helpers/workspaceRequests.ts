import type {
  WorkspaceMyRequestCardDto,
  WorkspacePrivateOverviewDto,
  WorkspaceRequestsResponseDto,
} from '@/lib/api/dto/workspace';

export type DecisionStage =
  | 'review_offers'
  | 'confirm_contract'
  | 'confirm_completion'
  | 'completed';

export function buildPrivateOverview(userId = 'client-user-1'): WorkspacePrivateOverviewDto {
  return {
    updatedAt: '2026-04-20T09:00:00.000Z',
    user: { userId, role: 'client' },
    preferredRole: 'customer',
    requestsByStatus: {
      draft: 0,
      published: 1,
      paused: 0,
      matched: 0,
      closed: 0,
      cancelled: 0,
      total: 1,
    },
    providerOffersByStatus: { sent: 0, accepted: 0, declined: 0, withdrawn: 0, total: 0 },
    clientOffersByStatus: { sent: 1, accepted: 0, declined: 0, withdrawn: 0, total: 1 },
    providerContractsByStatus: {
      pending: 0,
      confirmed: 0,
      in_progress: 0,
      completed: 0,
      cancelled: 0,
      total: 0,
    },
    clientContractsByStatus: {
      pending: 1,
      confirmed: 0,
      in_progress: 0,
      completed: 0,
      cancelled: 0,
      total: 1,
    },
    favorites: { requests: 0, providers: 0 },
    reviews: { asProvider: 0, asClient: 0 },
    ratingSummary: { average: 0, count: 0 },
    profiles: { providerCompleteness: 100, clientCompleteness: 100 },
    kpis: {
      myOpenRequests: 1,
      providerActiveContracts: 0,
      clientActiveContracts: 1,
      acceptanceRate: 100,
      activityProgress: 66,
      avgResponseMinutes: 20,
      recentOffers7d: 1,
    },
    insights: {
      providerCompletedThisMonth: 0,
      providerCompletedLastMonth: 0,
      providerCompletedDeltaKind: 'none',
      providerCompletedDeltaPercent: null,
    },
    providerMonthlySeries: [],
    clientMonthlySeries: [],
  };
}

function buildWorkspaceRequestCard(stage: DecisionStage) {
  const actionType =
    stage === 'review_offers'
      ? 'review_offers'
      : stage === 'confirm_contract'
        ? 'confirm_contract'
        : 'confirm_completion';
  const actionLabel =
    stage === 'review_offers'
      ? 'Angebote prüfen'
      : stage === 'confirm_contract'
        ? 'Vertrag bestätigen'
        : 'Abschluss bestätigen';

  return {
    id: 'workspace-card-1',
    requestId: 'req-1',
    role: 'customer',
    title: 'Rohr reinigen',
    category: 'Plumbing',
    city: 'Berlin',
    createdAt: '2026-04-20T09:00:00.000Z',
    nextEventAt: '2026-04-21T10:00:00.000Z',
    budget: 140,
    agreedPrice: 150,
    state: stage === 'completed' ? 'completed' : 'open',
    stateLabel: stage === 'completed' ? 'Abgeschlossen' : 'Offen',
    urgency: 'high',
    activity: {
      label: actionLabel,
      tone: 'warning',
    },
    progress: {
      currentStep:
        stage === 'review_offers' ? 'offers' : stage === 'confirm_contract' ? 'contract' : 'done',
      steps: [
        { key: 'request', label: 'Anfrage', status: 'done' },
        {
          key: 'offers',
          label: 'Angebote',
          status: stage === 'review_offers' ? 'current' : 'done',
        },
        {
          key: 'selection',
          label: 'Auswahl',
          status: stage === 'review_offers' ? 'upcoming' : 'done',
        },
        {
          key: 'contract',
          label: 'Vertrag',
          status: stage === 'confirm_contract' ? 'current' : 'done',
        },
        {
          key: 'done',
          label: 'Fertig',
          status: stage === 'confirm_completion' || stage === 'completed' ? 'current' : 'upcoming',
        },
      ],
    },
    quickActions: [],
    requestPreview: {
      href: '/workspace?section=requests&scope=my&period=90d&range=90d',
      imageUrl: null,
      imageCategoryKey: 'plumbing',
      badgeLabel: 'Kunde',
      categoryLabel: 'Rohrreinigung',
      title: 'Rohr reinigen',
      excerpt: 'Küche und Bad prüfen',
      cityLabel: 'Berlin',
      dateLabel: '21 Apr',
      priceLabel: '140 €',
      priceTrend: null,
      priceTrendLabel: null,
      tags: ['Rohr', 'Küche'],
    },
    status: {
      badgeLabel: stage === 'completed' ? 'Abgeschlossen' : 'Aktion nötig',
      badgeTone: stage === 'completed' ? 'success' : 'warning',
      actions: [],
    },
    decision: {
      needsAction: true,
      actionType,
      actionPriority: 100,
      actionPriorityLevel: 'high',
      actionLabel,
      actionReason: 'Bitte erledige den nächsten Schritt direkt in dieser Ansicht.',
      lastRelevantActivityAt: '2026-04-20T09:10:00.000Z',
      primaryAction: null,
    },
  } satisfies WorkspaceMyRequestCardDto;
}

export function buildWorkspaceRequestsResponse(stage?: DecisionStage) {
  const card = stage ? buildWorkspaceRequestCard(stage) : null;
  const total = card ? 1 : 0;
  return {
    section: 'requests',
    scope: 'my',
    header: {
      title: 'Meine Vorgänge',
      subtitle: 'Ein Fenster für Anfragen, Verträge und Entscheidungen.',
    },
    filters: {
      role: 'customer',
      state: 'attention',
      period: '90d',
      sort: 'activity',
    },
    summary: {
      items: [
        { key: 'all', label: 'Alle', value: total, isHighlighted: false },
        { key: 'attention', label: 'Aktiv', value: total, isHighlighted: true },
        { key: 'execution', label: 'In Ausführung', value: 0, isHighlighted: false },
        {
          key: 'completed',
          label: 'Abgeschlossen',
          value: stage === 'completed' ? 1 : 0,
          isHighlighted: false,
        },
      ],
    },
    list: {
      total,
      page: 1,
      limit: 20,
      hasMore: false,
      items: card ? [card] : [],
    },
    decisionPanel: {
      summary: {
        totalNeedsAction: total,
        highPriorityCount: total,
        newOffersCount: stage === 'review_offers' ? 1 : 0,
        replyRequiredCount: 0,
        confirmCompletionCount: stage === 'confirm_completion' || stage === 'completed' ? 1 : 0,
        overdueCount: 0,
      },
      primaryAction: {
        label: 'Jetzt handeln',
        mode: 'decision',
        targetFilter: 'needs_action',
      },
      queue: card
        ? [
            {
              requestId: card.requestId,
              title: card.title,
              actionType: card.decision.actionType,
              actionLabel: card.decision.actionLabel,
              actionPriority: card.decision.actionPriority,
              actionPriorityLevel: card.decision.actionPriorityLevel,
              actionReason: card.decision.actionReason,
              categoryLabel: card.requestPreview.categoryLabel,
              cityLabel: card.requestPreview.cityLabel,
            },
          ]
        : [],
      overview: {
        highUrgency: total,
        inProgress: 0,
        completedThisPeriod: stage === 'completed' ? 1 : 0,
      },
    },
    sidePanel: null,
  } satisfies WorkspaceRequestsResponseDto;
}

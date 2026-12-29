/** @vitest-environment happy-dom */
import * as React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';

import { useCreateRequestSubmit } from '@/features/workspace/requests/create/page/useCreateRequestSubmit';
import type { CreateRequestValues } from '@/features/workspace/requests/create/createRequest.schema';
import { ApiError } from '@/lib/api/http-error';
import { createRequest, publishMyRequest, uploadRequestPhotos } from '@/lib/api/requests';
import { toast } from 'sonner';

vi.mock('@/lib/api/requests', () => ({
  createRequest: vi.fn(),
  publishMyRequest: vi.fn(),
  uploadRequestPhotos: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: {
    message: vi.fn(),
    error: vi.fn(),
    success: vi.fn(),
  },
}));

const createRequestMock = vi.mocked(createRequest);
const publishMyRequestMock = vi.mocked(publishMyRequest);
const uploadRequestPhotosMock = vi.mocked(uploadRequestPhotos);

const toastMessageMock = vi.mocked(toast.message);
const toastErrorMock = vi.mocked(toast.error);
const toastSuccessMock = vi.mocked(toast.success);

type SubmitHandler = ReturnType<typeof useCreateRequestSubmit>;
type SubmitParams = Parameters<typeof useCreateRequestSubmit>[0];

let capturedSubmit: SubmitHandler | null = null;

function SubmitProbe(props: SubmitParams) {
  const submit = useCreateRequestSubmit(props);
  React.useEffect(() => {
    capturedSubmit = submit;
  }, [submit]);
  return <div data-testid="submit-probe" />;
}

function buildValidValues(overrides: Partial<CreateRequestValues> = {}): CreateRequestValues {
  return {
    title: 'Window cleaning in apartment',
    serviceKey: 'window-cleaning',
    cityId: 'berlin',
    propertyType: 'apartment',
    area: 50,
    price: 120,
    preferredDate: '2026-04-12',
    isRecurring: false,
    description: '  Need help with windows  ',
    tags: ['fast'],
    ...overrides,
  };
}

function buildSubmitEvent(intent: 'draft' | 'publish'): React.BaseSyntheticEvent {
  const submitter = document.createElement('button');
  submitter.value = intent;
  return {
    nativeEvent: {
      submitter,
    },
  } as React.BaseSyntheticEvent;
}

function setupSubmit(overrides: Partial<SubmitParams> = {}) {
  const push = vi.fn();
  const onSubmitIntentChange = vi.fn();
  const clearDraft = vi.fn();

  const params: SubmitParams = {
    t: (key) => String(key),
    router: { push },
    authStatus: 'authenticated',
    searchParams: {
      toString: () => 'service=window-cleaning&city=berlin',
    },
    isDirectProviderFlow: false,
    availableDaySet: new Set<string>(),
    directSelectDateError: 'request.directSelectDateError',
    photoItems: [],
    onSubmitIntentChange,
    clearDraft,
    ...overrides,
  };

  const queryClient = new QueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <SubmitProbe {...params} />
    </QueryClientProvider>,
  );
  expect(capturedSubmit).toBeTypeOf('function');

  return {
    queryClient,
    push,
    onSubmitIntentChange,
    clearDraft,
  };
}

describe('useCreateRequestSubmit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedSubmit = null;

    createRequestMock.mockResolvedValue({ id: 'request-1' } as never);
    publishMyRequestMock.mockResolvedValue({ id: 'request-1' } as never);
    uploadRequestPhotosMock.mockResolvedValue({ urls: ['https://cdn.example.com/a.jpg'] } as never);
  });

  afterEach(() => {
    cleanup();
  });

  it('blocks direct flow submit when selected date is outside available slots', async () => {
    const { push, onSubmitIntentChange, clearDraft } = setupSubmit({
      isDirectProviderFlow: true,
      availableDaySet: new Set(['2026-04-15']),
      directSelectDateError: 'request.directSelectDateError',
    });

    const values = buildValidValues({ preferredDate: '2026-04-12' });

    await act(async () => {
      await capturedSubmit?.(values);
    });

    expect(createRequestMock).not.toHaveBeenCalled();
    expect(uploadRequestPhotosMock).not.toHaveBeenCalled();
    expect(publishMyRequestMock).not.toHaveBeenCalled();
    expect(toastErrorMock).toHaveBeenCalledWith('request.directSelectDateError');
    expect(push).not.toHaveBeenCalled();
    expect(clearDraft).not.toHaveBeenCalled();
    expect(onSubmitIntentChange).toHaveBeenNthCalledWith(1, 'publish');
    expect(onSubmitIntentChange).toHaveBeenLastCalledWith(null);
  });

  it('continues create/publish flow when photo upload is forbidden (403)', async () => {
    uploadRequestPhotosMock.mockRejectedValueOnce(new ApiError('Forbidden', 403));
    const { push, clearDraft, onSubmitIntentChange } = setupSubmit({
      photoItems: [{ file: new File(['x'], 'photo.png', { type: 'image/png' }) }],
    });

    const values = buildValidValues();

    await act(async () => {
      await capturedSubmit?.(values);
    });

    expect(uploadRequestPhotosMock).toHaveBeenCalledTimes(1);
    expect(toastMessageMock).toHaveBeenCalledWith('request.photosUploadForbidden');
    expect(createRequestMock).toHaveBeenCalledTimes(1);
    expect(createRequestMock).toHaveBeenCalledWith(
      expect.objectContaining({
        preferredDate: new Date(values.preferredDate).toISOString(),
        description: 'Need help with windows',
        photos: undefined,
        tags: ['fast'],
        price: 120,
      }),
    );
    expect(publishMyRequestMock).toHaveBeenCalledWith('request-1');
    expect(clearDraft).toHaveBeenCalledTimes(1);
    expect(toastSuccessMock).toHaveBeenCalledWith('request.published');
    expect(push).toHaveBeenCalledWith('/workspace?section=requests');
    expect(onSubmitIntentChange).toHaveBeenNthCalledWith(1, 'publish');
    expect(onSubmitIntentChange).toHaveBeenLastCalledWith(null);
  });

  it('invalidates cached market and owner views after publication', async () => {
    const { queryClient } = setupSubmit();
    const keys = [
      ['workspace-requests', 'market'],
      ['workspace-requests', 'my'],
      ['workspace-public-snapshot', 'recent'],
      ['workspace-private-overview', '30d'],
      ['workspace-public-summary', 1],
    ];
    keys.forEach((key) => queryClient.setQueryData(key, []));

    await act(async () => {
      await capturedSubmit?.(buildValidValues(), buildSubmitEvent('publish'));
    });

    for (const key of keys) {
      expect(queryClient.getQueryState(key)?.isInvalidated, key.join('/')).toBe(true);
    }
  });

  it('resumes the saved draft instead of creating another when publish requires login', async () => {
    publishMyRequestMock.mockRejectedValueOnce(new ApiError('Unauthorized', 401));
    const { push, clearDraft } = setupSubmit();

    await act(async () => {
      await capturedSubmit?.(buildValidValues(), buildSubmitEvent('publish'));
    });

    expect(createRequestMock).toHaveBeenCalledTimes(1);
    expect(publishMyRequestMock).toHaveBeenCalledWith('request-1');
    const login = new URL(push.mock.calls[0][0], 'http://localhost');
    expect(login.pathname).toBe('/auth/login');
    const next = new URL(login.searchParams.get('next')!, login.origin);
    expect(next.pathname).toBe('/workspace');
    expect(next.searchParams.get('scope')).toBe('my');
    expect(next.searchParams.get('mode')).toBe('edit');
    expect(next.searchParams.get('requestId')).toBe('request-1');
    expect(clearDraft).toHaveBeenCalledOnce();
    expect(toastSuccessMock).not.toHaveBeenCalled();
  });

  it('keeps the existing draft editable if publication fails without expiring the session', async () => {
    publishMyRequestMock.mockRejectedValueOnce(new ApiError('Unavailable', 503));
    const { push, clearDraft } = setupSubmit();

    await act(async () => {
      await capturedSubmit?.(buildValidValues(), buildSubmitEvent('publish'));
    });

    const next = new URL(push.mock.calls[0][0], 'http://localhost');
    expect(next.pathname).toBe('/workspace');
    expect(next.searchParams.get('mode')).toBe('edit');
    expect(next.searchParams.get('requestId')).toBe('request-1');
    expect(clearDraft).toHaveBeenCalledOnce();
    expect(toastErrorMock).toHaveBeenCalledWith('Unavailable');
    expect(toastSuccessMock).not.toHaveBeenCalled();
  });

  it('redirects to login on API 401 and keeps resumable next path intent', async () => {
    createRequestMock.mockRejectedValueOnce(new ApiError('Unauthorized', 401));
    const { push, clearDraft, onSubmitIntentChange } = setupSubmit();

    await act(async () => {
      await capturedSubmit?.(buildValidValues(), buildSubmitEvent('draft'));
    });

    expect(clearDraft).not.toHaveBeenCalled();
    expect(toastErrorMock).not.toHaveBeenCalled();
    expect(toastMessageMock).toHaveBeenCalledWith('requestDetails.loginRequired');
    expect(push).toHaveBeenCalledTimes(1);

    const pushedHref = String(push.mock.calls[0]?.[0] ?? '');
    const loginUrl = new URL(pushedHref, 'http://localhost');
    expect(loginUrl.pathname).toBe('/auth/login');

    const next = loginUrl.searchParams.get('next') ?? '';
    const nextUrl = new URL(next, 'http://localhost');
    expect(nextUrl.pathname).toBe('/workspace');
    expect(nextUrl.searchParams.get('section')).toBe('requests');
    expect(nextUrl.searchParams.get('scope')).toBe('my');
    expect(nextUrl.searchParams.get('mode')).toBe('create');
    expect(nextUrl.searchParams.get('requestCreate')).toBeNull();
    expect(nextUrl.searchParams.get('period')).toBe('90d');
    expect(nextUrl.searchParams.get('range')).toBe('90d');
    expect(nextUrl.searchParams.get('service')).toBe('window-cleaning');
    expect(nextUrl.searchParams.get('city')).toBe('berlin');
    expect(nextUrl.searchParams.get('intent')).toBe('draft');
    expect(onSubmitIntentChange).toHaveBeenNthCalledWith(1, 'draft');
    expect(onSubmitIntentChange).toHaveBeenLastCalledWith(null);
  });
});

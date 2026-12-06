import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { AppNoticeModal, type AppNoticeModalProps, type AppNoticeTone } from '@/components/ui/alert-panels';
import { TopNeonToast, type TopNeonToastTone } from '@/components/ui/top-neon-toast';
import { getUserErrorInfo } from '@/lib/user-error';

export type ShowToastOptions =
  | string
  | {
      message: string;
      title?: string;
      tone?: TopNeonToastTone;
      durationMs?: number;
    };

export type ShowNoticeOptions = Omit<AppNoticeModalProps, 'visible' | 'onClose'>;

export type ShowErrorNoticeOptions = {
  title: string;
  fallbackMessage: string;
  tone?: AppNoticeTone;
  actionLabel?: string;
  onAction?: () => void;
  showCancel?: boolean;
  cancelLabel?: string;
};

type FeedbackContextValue = {
  showToast: (options: ShowToastOptions) => void;
  showErrorToast: (err: unknown, fallbackMessage: string, fallbackTitle?: string) => void;
  showNotice: (options: ShowNoticeOptions) => void;
  showErrorNotice: (err: unknown, options: ShowErrorNoticeOptions) => void;
  dismissToast: () => void;
  dismissNotice: () => void;
};

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toastState, setToastState] = useState<{
    visible: boolean;
    title?: string;
    message: string;
    tone: TopNeonToastTone;
  }>({
    visible: false,
    message: '',
    tone: 'success',
  });

  const [noticeState, setNoticeState] = useState<ShowNoticeOptions | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastState((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, []);

  const showToast = useCallback((options: ShowToastOptions) => {
    const normalized =
      typeof options === 'string' ? { message: options, tone: 'success' as const } : options;
    const tone: TopNeonToastTone = normalized.tone ?? 'success';
    const durationMs =
      normalized.durationMs ?? (tone === 'error' || tone === 'warning' ? 3600 : 2600);

    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }

    setToastState({
      visible: true,
      title: normalized.title,
      message: normalized.message,
      tone,
    });

    toastTimerRef.current = setTimeout(() => {
      toastTimerRef.current = null;
      setToastState((prev) => ({ ...prev, visible: false }));
    }, durationMs);
  }, []);

  const showErrorToast = useCallback(
    (err: unknown, fallbackMessage: string, fallbackTitle?: string) => {
      const info = getUserErrorInfo(err, fallbackMessage, fallbackTitle);
      showToast({
        tone: 'error',
        title: info.title,
        message: info.message,
      });
    },
    [showToast]
  );

  const dismissNotice = useCallback(() => {
    setNoticeState(null);
  }, []);

  const showNotice = useCallback((options: ShowNoticeOptions) => {
    setNoticeState(options);
  }, []);

  const showErrorNotice = useCallback((err: unknown, options: ShowErrorNoticeOptions) => {
    const info = getUserErrorInfo(err, options.fallbackMessage, options.title);
    setNoticeState({
      tone: options.tone ?? 'error',
      eyebrowText: info.reasonLabel,
      title: options.title,
      message: info.message,
      actionLabel: options.actionLabel,
      onAction: options.onAction,
      showCancel: options.showCancel,
      cancelLabel: options.cancelLabel,
    });
  }, []);

  const value = useMemo<FeedbackContextValue>(
    () => ({
      showToast,
      showErrorToast,
      showNotice,
      showErrorNotice,
      dismissToast,
      dismissNotice,
    }),
    [showToast, showErrorToast, showNotice, showErrorNotice, dismissToast, dismissNotice]
  );

  const handleNoticeAction = useCallback(() => {
    const fn = noticeState?.onAction;
    setNoticeState(null);
    fn?.();
  }, [noticeState]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <TopNeonToast
        visible={toastState.visible}
        title={toastState.title}
        message={toastState.message}
        tone={toastState.tone}
        onDismiss={dismissToast}
      />
      <AppNoticeModal
        visible={Boolean(noticeState)}
        tone={noticeState?.tone ?? 'error'}
        eyebrowText={noticeState?.eyebrowText}
        title={noticeState?.title ?? ''}
        message={noticeState?.message ?? ''}
        actionLabel={noticeState?.actionLabel}
        onAction={noticeState?.onAction ? handleNoticeAction : undefined}
        showCancel={noticeState?.showCancel}
        cancelLabel={noticeState?.cancelLabel}
        onClose={dismissNotice}
      />
    </FeedbackContext.Provider>
  );
}

export function useFeedback(): FeedbackContextValue {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    throw new Error('useFeedback must be used within FeedbackProvider');
  }
  return ctx;
}

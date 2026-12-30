import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, RefreshCw, WifiOff } from 'lucide-react';
import apiClient from '../../api/client';

const SLOW_THRESHOLD_MS = 2200;
const REQUEST_TIMEOUT_MS = 25000;
const RETRY_DELAY_MS = 2500;
const MAX_TOTAL_WAIT_MS = 95000;

/**
 * Silently pings /api/health on initial load to wake up free-tier hosting (Render).
 * Stays hidden when the backend is already warm (< 2.2s response).
 * Only displays a calm status pill when a cold start is actually happening.
 */
const ServerWakeupBanner = () => {
  const [status, setStatus] = useState('checking'); // 'checking' | 'waking' | 'ready' | 'error'
  const [visible, setVisible] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const startedAtRef = useRef(0);
  const cancelledRef = useRef(false);
  const wasVisibleRef = useRef(false);
  const slowTimerRef = useRef(null);
  const hideTimerRef = useRef(null);
  const tickTimerRef = useRef(null);

  const clearTimers = () => {
    if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (tickTimerRef.current) clearInterval(tickTimerRef.current);
  };

  const wakeServer = useCallback(async () => {
    clearTimers();
    cancelledRef.current = false;
    wasVisibleRef.current = false;
    startedAtRef.current = Date.now();
    setStatus('checking');
    setElapsedSec(0);

    // Only surface the notice if the API hasn't answered quickly
    slowTimerRef.current = setTimeout(() => {
      if (!cancelledRef.current) {
        wasVisibleRef.current = true;
        setVisible(true);
        setStatus((prev) => (prev === 'ready' ? prev : 'waking'));
      }
    }, SLOW_THRESHOLD_MS);

    tickTimerRef.current = setInterval(() => {
      if (!cancelledRef.current) {
        setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
      }
    }, 1000);

    while (!cancelledRef.current) {
      try {
        await apiClient.get('/health', { timeout: REQUEST_TIMEOUT_MS });
        if (cancelledRef.current) return;

        clearTimers();
        setStatus('ready');

        // If the user actually saw the waking banner, briefly confirm readiness before hiding
        if (wasVisibleRef.current) {
          hideTimerRef.current = setTimeout(() => {
            if (!cancelledRef.current) {
              wasVisibleRef.current = false;
              setVisible(false);
            }
          }, 2200);
        }
        return;
      } catch {
        if (cancelledRef.current) return;

        const elapsed = Date.now() - startedAtRef.current;
        if (elapsed >= MAX_TOTAL_WAIT_MS) {
          clearTimers();
          wasVisibleRef.current = true;
          setVisible(true);
          setStatus('error');
          return;
        }

        // Wait briefly before retrying while the server spins up
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }
  }, []);

  useEffect(() => {
    wakeServer();
    return () => {
      cancelledRef.current = true;
      clearTimers();
    };
  }, [wakeServer]);

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-4 left-1/2 z-50 w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 sm:bottom-5"
      role="status"
      aria-live="polite"
    >
      {status === 'waking' && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#17594a]/25 bg-white/95 px-4 py-3.5 shadow-soft backdrop-blur-md">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#eef7f4] text-[#17594a]">
            <Loader2 className="h-4 w-4 animate-spin" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display text-sm font-semibold text-[#141619]">
                Waking up the API server…
              </p>
              <span className="shrink-0 rounded-full border border-[#141619]/10 bg-[#f4f7f5] px-2 py-0.5 font-mono text-[10px] font-medium text-[#17594a] tabular-nums">
                {elapsedSec}s
              </span>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-[#5a6270]">
              Hosted on Render&apos;s free tier — first load usually takes{' '}
              <span className="font-medium text-[#141619]">20–50 seconds</span>. Feel free to
              enter your credentials; Sweety connects automatically.
            </p>
          </div>
        </div>
      )}

      {status === 'ready' && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-[#17594a]/25 bg-[#eef7f4] px-4 py-3 text-sm font-medium text-[#17594a] shadow-soft">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Server is awake and ready.</span>
        </div>
      )}

      {status === 'error' && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-white/95 px-4 py-3.5 shadow-soft backdrop-blur-md">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <WifiOff className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm font-semibold text-[#141619]">
              Server is taking longer than expected
            </p>
            <p className="mt-0.5 text-xs text-[#5a6270]">
              The backend may still be starting up or temporarily unavailable.
            </p>
            <button
              type="button"
              onClick={wakeServer}
              className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-[#141619]/12 bg-[#f4f7f5] px-3 py-1.5 font-mono text-[11px] font-medium text-[#141619] transition-colors hover:border-[#17594a] hover:text-[#17594a]"
            >
              <RefreshCw className="h-3 w-3" />
              Retry connection
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ServerWakeupBanner;

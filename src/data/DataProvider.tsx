import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DATA_MODE, REFRESH_MS } from '../config/site';
import { fetchLiveData } from './api';
import type { DataStatus, Project, SiteData } from './types';
import { sampleSiteData } from './sampleData';

const CACHE_KEY = 'dic:live-cache:v1';

interface DataState {
  mode: 'DEMO' | 'LIVE';
  status: DataStatus;
  data: SiteData | null;
  error?: string;
  lastFetched?: number;
  /** WORK 컬렉션 (WORK + BOTH), 표시 순서대로 */
  works: Project[];
  /** ARCHIVE 그리드 (ARCHIVE + BOTH) */
  archive: Project[];
  refresh: () => void;
}

const Ctx = createContext<DataState | null>(null);

const byOrder = (a: Project, b: Project) => a.order - b.order || a.title.localeCompare(b.title);

function readCache(): { data: SiteData; at: number } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function writeCache(data: SiteData) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ data, at: Date.now() }));
  } catch {
    /* 저장 공간이 없거나 차단된 환경 — 무시 */
  }
}

export function DataProvider({ children }: { children: ReactNode }) {
  const isDemo = DATA_MODE === 'DEMO';
  const cached = useRef(isDemo ? null : readCache());
  const [data, setData] = useState<SiteData | null>(isDemo ? sampleSiteData : cached.current?.data ?? null);
  const [status, setStatus] = useState<DataStatus>(isDemo ? 'ready' : 'loading');
  const [error, setError] = useState<string>();
  const [lastFetched, setLastFetched] = useState<number | undefined>(cached.current?.at);
  const inflight = useRef<AbortController | null>(null);
  const lastAttempt = useRef(0);

  const load = useCallback(async () => {
    if (isDemo) return;
    inflight.current?.abort();
    const ctrl = new AbortController();
    inflight.current = ctrl;
    lastAttempt.current = Date.now();
    try {
      const next = await fetchLiveData(ctrl.signal);
      setData(next);
      setStatus('ready');
      setError(undefined);
      setLastFetched(Date.now());
      writeCache(next);
    } catch (e) {
      if (ctrl.signal.aborted) return;
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
      // 이전에 정상적으로 받은 데이터가 있으면 그대로 보여주고 '오래된 데이터' 표시
      // 없으면 오류 화면 — 샘플 작품을 실제 작품처럼 보여주지 않습니다.
      setStatus((prev) => (prev === 'ready' || prev === 'stale' || cached.current ? 'stale' : 'error'));
    }
  }, [isDemo]);

  useEffect(() => {
    if (isDemo) return;
    load();
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastAttempt.current > 60_000) load();
    };
    document.addEventListener('visibilitychange', onVisible);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, REFRESH_MS);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
      inflight.current?.abort();
    };
  }, [isDemo, load]);

  const value = useMemo<DataState>(() => {
    const projects = data?.projects ?? [];
    return {
      mode: DATA_MODE,
      status,
      data,
      error,
      lastFetched,
      works: projects.filter((p) => p.display !== 'ARCHIVE').sort(byOrder),
      archive: projects.filter((p) => p.display !== 'WORK').sort(byOrder),
      refresh: load,
    };
  }, [data, status, error, lastFetched, load]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSiteData() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSiteData must be used inside <DataProvider>');
  return v;
}

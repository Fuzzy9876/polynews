import { ref, watch, onUnmounted } from 'vue';

const interval = ref(0);
let initialized = false;
let timerId: ReturnType<typeof setInterval> | null = null;

export const REFRESH_OPTIONS = [
  { label: '关闭', value: 0 },
  { label: '15分', value: 15 },
  { label: '30分', value: 30 },
  { label: '60分', value: 60 },
] as const;

function startTimer(callback: () => void) {
  stopTimer();
  if (interval.value > 0) {
    timerId = setInterval(callback, interval.value * 60 * 1000);
  }
}

function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

export function useAutoRefresh(onRefresh: () => void) {
  if (!initialized) {
    initialized = true;
    const stored = localStorage.getItem('polynews-refresh-interval');
    if (stored) {
      const val = parseInt(stored, 10);
      if (REFRESH_OPTIONS.some((o) => o.value === val)) {
        interval.value = val;
      }
    }
  }

  watch(
    interval,
    () => {
      localStorage.setItem('polynews-refresh-interval', String(interval.value));
      startTimer(onRefresh);
    },
    { immediate: true },
  );

  onUnmounted(() => stopTimer());

  function setIntervalValue(val: number) {
    interval.value = val;
  }

  return { interval, setInterval: setIntervalValue };
}

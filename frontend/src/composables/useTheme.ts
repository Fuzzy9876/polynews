import { ref, watchEffect } from 'vue';

const isDark = ref(false);
let initialized = false;

function initTheme() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const stored = localStorage.getItem('polynews-theme');
  if (stored) {
    isDark.value = stored === 'dark';
  } else {
    isDark.value = window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  watchEffect(() => {
    document.documentElement.classList.toggle('dark', isDark.value);
    localStorage.setItem('polynews-theme', isDark.value ? 'dark' : 'light');
  });
}

export function useTheme() {
  initTheme();

  function toggleTheme() {
    isDark.value = !isDark.value;
  }

  return { isDark, toggleTheme };
}

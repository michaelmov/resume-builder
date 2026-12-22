/**
 * How far below the top of the window the app's top bars must start.
 *
 * On iPadOS 26+ an installed web app has its window controls and a blurred
 * band drawn over the top of the window, and neither is reported through
 * `env(safe-area-inset-*)` or `env(titlebar-area-*)`. The inline script in
 * `index.html` detects that case and sets `--top-chrome-inset`; everywhere
 * else it is unset and this resolves to `0px`.
 *
 * Apply it once per column that touches the top edge — a bar that already
 * sits below another inset bar must not add it again.
 */
export const TOP_CHROME_INSET = 'var(--top-chrome-inset, 0px)';

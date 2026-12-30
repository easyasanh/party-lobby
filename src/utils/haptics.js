/**
 * Lightweight tactile haptics helper for phone controllers.
 * Uses navigator.vibrate when supported and silently no-ops on desktop / unsupported browsers.
 */

export function triggerHaptic(pattern = 12) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on unsupported devices
  }
}

export const hapticTap = () => triggerHaptic(12);
export const hapticSuccess = () => triggerHaptic([18, 40, 28]);
export const hapticError = () => triggerHaptic([55, 35, 75]);
export const hapticTurn = () => triggerHaptic([22, 45, 22]);

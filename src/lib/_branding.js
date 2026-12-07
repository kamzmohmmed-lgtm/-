const BRANDING_SEED_KEY = '__khidmati_branding_seed'
const listeners = new Set()

export function readBrandingSeed() {
  try {
    const raw = localStorage.getItem(BRANDING_SEED_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function writeBrandingSeed(branding) {
  try {
    if (!branding) return
    localStorage.setItem(BRANDING_SEED_KEY, JSON.stringify(branding))
    for (const fn of [...listeners]) {
      try { fn(branding) } catch {}
    }
  } catch {}
}

export function brandingHidden() {
  return false
}

export function brandingKnown() {
  return Boolean(readBrandingSeed())
}

export function onBrandingChange(cb) {
  if (typeof cb !== 'function') return () => {}
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export async function refreshBranding() {
  return fetchBranding()
}

export async function fetchBranding() {
  const cached = readBrandingSeed()
  return {
    appName: cached?.appName || 'خدمتي',
    appIcon: cached?.appIcon || '/logo.png',
    themeColor: cached?.themeColor || '#10b981',
    ...(cached || {}),
  }
}

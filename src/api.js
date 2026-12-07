import { db } from './lib/db'
import { social } from './lib/social'
import { storage } from './lib/storage'

export const LOGO_URL = "/images/khidmati_logo.png"

export const numFmt = new Intl.NumberFormat('ar-EG-u-nu-latn', { maximumFractionDigits: 0 })

export function fmt(n) {
  return numFmt.format(Math.round(Number(n) || 0))
}

export function money(n) {
  return `${fmt(n)} ريال`
}

export function dateLabel(value) {
  if (!value) return ''
  try {
    return new Date(value).toLocaleString('ar-EG-u-nu-latn', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

export function shortDate(value) {
  if (!value) return ''
  try {
    return new Date(value).toLocaleDateString('ar-EG-u-nu-latn', { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return ''
  }
}

export function orderNumber() {
  const d = new Date()
  const stamp = `${d.getFullYear()}`.slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0')
  return `KH-${stamp}-${Math.floor(1000 + Math.random() * 9000)}`
}

export function invoiceNumber() {
  const d = new Date()
  return `INV-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}-${Math.floor(100000 + Math.random() * 899999)}`
}

/** رفع صورة (منتج / متجر / إثبات تحويل) وإرجاع رابطها الدائم. */
export async function uploadImage(file) {
  const { url } = await storage.upload(file, file.name)
  return url
}

/** متجر التاجر الحالي (إن وجد). */
export async function fetchMyStore(userId) {
  if (!userId) return null
  const rows = await db.selectShared('stores', { ownerId: userId }, { limit: 1 })
  return rows[0] || null
}

/** مجموعة صلاحيات المتجر — مجموعة واحدة ثابتة لكل تاجر. */
export async function ensureStoreGroup(storeName, userId) {
  const g = await social.getOrCreateGroup({ name: `متجر ${storeName}`, key: `store-${userId}` })
  try {
    await social.joinGroup(g.id)
  } catch {
    /* عضو بالفعل */
  }
  return g
}

/* ============ حسابات الدفع (يديرها مالك التطبيق) ============ */

export const ACCOUNTS_COLLECTION = 'payment_accounts'

/** كل حسابات الاستلام المفعّلة — يراها كل الزوار عند اختيار التحويل. */
export async function fetchPaymentAccounts() {
  try {
    const rows = await db.selectShared(ACCOUNTS_COLLECTION, {}, { order: 'createdAt' })
    return (rows || []).filter((a) => a.active !== false)
  } catch {
    return []
  }
}

export async function addPaymentAccount(data) {
  return db.insertShared(
    ACCOUNTS_COLLECTION,
    {
      label: data.label?.trim() || '',
      kind: data.kind || 'wallet',
      accountNumber: data.accountNumber?.trim() || '',
      beneficiary: data.beneficiary?.trim() || '',
      note: data.note?.trim() || '',
      active: true,
      createdAt: new Date().toISOString(),
    },
    undefined,
    { visibleTo: 'public' },
  )
}

export async function updatePaymentAccount(id, patch) {
  return db.updateShared(ACCOUNTS_COLLECTION, id, patch)
}

/** نسخ نص إلى الحافظة مع بديل للمتصفحات القديمة. */
export async function copyText(text) {
  const value = String(text || '')
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value)
      return true
    }
  } catch {
    /* نكمل بالبديل */
  }
  try {
    const el = document.createElement('textarea')
    el.value = value
    el.style.position = 'fixed'
    el.style.opacity = '0'
    document.body.appendChild(el)
    el.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(el)
    return ok
  } catch {
    return false
  }
}

export function averageRating(list) {
  if (!list || !list.length) return 0
  const sum = list.reduce((a, r) => a + (Number(r.rating) || 0), 0)
  return Math.round((sum / list.length) * 10) / 10
}

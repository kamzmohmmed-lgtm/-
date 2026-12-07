import { supabase } from './db.js'

const SUPABASE_ANON_KEY =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_SUPABASE_ANON_KEY) || ''

let currentToken = SUPABASE_ANON_KEY

export function getSupabaseToken() {
  return currentToken || SUPABASE_ANON_KEY
}

export function setSupabaseToken(token) {
  if (token) {
    currentToken = token
    try {
      supabase.auth.setSession({
        access_token: token,
        refresh_token: token,
      })
    } catch {}
  }
}

export async function ensureSupabaseToken() {
  return getSupabaseToken()
}


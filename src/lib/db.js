import { createClient } from '@supabase/supabase-js'

const rawUrl = import.meta.env.VITE_SUPABASE_URL || "https://placeholder.supabase.co";
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "placeholder-anon-key";
const supabaseUrl = /^https?:\/\//.test(rawUrl) ? rawUrl : "https://placeholder.supabase.co";
const supabaseAnonKey = rawKey || "placeholder-anon-key";

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

function makeId() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function mapRow(row) {
  if (!row) return null
  return {
    id: row.record_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    _createdBy: row.owner_id,
    _shared: row.is_shared,
    ...(row.data || {}),
  }
}

function applyFilters(query, filters = {}) {
  for (const [key, val] of Object.entries(filters || {})) {
    if (val === undefined) continue
    const col = key === 'id' ? 'record_id' : `data->>${key}`
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      if ('gte' in val) query = query.gte(col, val.gte)
      if ('gt' in val) query = query.gt(col, val.gt)
      if ('lte' in val) query = query.lte(col, val.lte)
      if ('lt' in val) query = query.lt(col, val.lt)
      if ('ne' in val) query = query.neq(col, val.ne)
      if ('in' in val && Array.isArray(val.in)) query = query.in(col, val.in)
    } else if (val === null) {
      query = query.is(col, null)
    } else {
      query = query.eq(col, String(val))
    }
  }
  return query
}

async function selectRows(tableName, filters = {}, options = {}) {
  let query = supabase.from('app_records_v2').select('*').eq('collection_name', tableName)
  query = applyFilters(query, filters)

  if (options.order) {
    const desc = String(options.order).startsWith('-')
    const field = desc ? String(options.order).slice(1) : String(options.order)
    const orderCol = field === 'createdAt' ? 'created_at' : `data->>${field}`
    query = query.order(orderCol, { ascending: !desc })
  } else {
    query = query.order('created_at', { ascending: false })
  }

  const limit = options.limit || 200
  const offset = options.offset || 0
  query = query.range(offset, offset + limit - 1)

  const { data, error } = await query
  if (error) throw error
  return (data || []).map(mapRow)
}

async function insertRow(tableName, payload, id, options = {}) {
  const rowId = id || payload?.id || makeId()
  const cleanData = { ...(payload || {}) }
  delete cleanData.id
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  const ownerId = uuidRegex.test(String(options?.ownerId || '')) ? String(options.ownerId) : null

  const rowPayload = {
    record_id: String(rowId),
    collection_name: tableName,
    data: cleanData,
    is_shared: Boolean(options?.shared || options?.isShared || false),
  }
  if (ownerId) rowPayload.owner_id = ownerId

  const { data, error } = await supabase
    .from('app_records_v2')
    .insert(rowPayload)
    .select()
    .single()

  if (error) throw error
  return mapRow(data)
}

async function updateRow(tableName, id, patch) {
  const existing = await getRow(tableName, id)
  if (!existing) return null
  const merged = { ...existing, ...patch }
  delete merged.id
  delete merged.createdAt
  delete merged.updatedAt
  delete merged._createdBy
  delete merged._shared

  const { data, error } = await supabase
    .from('app_records_v2')
    .update({ data: merged, updated_at: new Date().toISOString() })
    .eq('collection_name', tableName)
    .eq('record_id', String(id))
    .select()
    .single()

  if (error) throw error
  return mapRow(data)
}

async function getRow(tableName, id) {
  const { data, error } = await supabase
    .from('app_records_v2')
    .select('*')
    .eq('collection_name', tableName)
    .eq('record_id', String(id))
    .maybeSingle()

  if (error) throw error
  return mapRow(data)
}

async function deleteRow(tableName, id) {
  const { error } = await supabase
    .from('app_records_v2')
    .delete()
    .eq('collection_name', tableName)
    .eq('record_id', String(id))

  if (error) throw error
  return true
}

export const db = {
  insert: (t, d, id, opts) => insertRow(t, d, id, opts),
  insertShared: (t, d, id, opts) => insertRow(t, d, id, opts),
  insertMany: async (t, rows) => Promise.all((rows || []).map((r) => insertRow(t, r))),
  insertManyShared: async (t, rows, opts) =>
    Promise.all((rows || []).map((r) => insertRow(t, r, undefined, opts))),
  select: (t, f, opts) => selectRows(t, f, opts),
  selectShared: (t, f, opts) => selectRows(t, f, opts),
  selectAll: (t, f, opts) => selectRows(t, f, { ...opts, limit: 5000 }),
  selectAllShared: (t, f, opts) => selectRows(t, f, { ...opts, limit: 5000 }),
  get: (t, id) => getRow(t, id),
  getShared: (t, id) => getRow(t, id),
  update: (t, id, d) => updateRow(t, id, d),
  updateShared: (t, id, d) => updateRow(t, id, d),
  upsert: async (t, d, id, opts = {}) => {
    const rowId = String(id || d?.id || makeId());
    const cleanData = { ...(d || {}) };
    delete cleanData.id;
    delete cleanData.createdAt;
    delete cleanData.updatedAt;
    delete cleanData._createdBy;
    delete cleanData._shared;
    delete cleanData._synced;

    const existing = await getRow(t, rowId);
    if (existing) {
      const merged = { ...existing, ...cleanData };
      delete merged.id;
      delete merged.createdAt;
      delete merged.updatedAt;
      delete merged._createdBy;
      delete merged._shared;

      const { data, error } = await supabase
        .from("app_records_v2")
        .update({ data: merged, updated_at: new Date().toISOString() })
        .eq("collection_name", t)
        .eq("record_id", rowId)
        .select()
        .single();

      if (error) throw error;
      return mapRow(data);
    } else {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      const ownerId = uuidRegex.test(String(opts?.ownerId || "")) ? String(opts.ownerId) : null;

      const rowPayload = {
        record_id: rowId,
        collection_name: t,
        data: cleanData,
        is_shared: Boolean(opts?.shared || opts?.isShared || false),
      };
      if (ownerId) rowPayload.owner_id = ownerId;

      const { data, error } = await supabase
        .from("app_records_v2")
        .insert(rowPayload)
        .select()
        .single();

      if (error) throw error;
      return mapRow(data);
    }
  },
  upsertShared: async (t, d, id, opts) =>
    (await getRow(t, id)) ? updateRow(t, id, d) : insertRow(t, d, id, opts),
  delete: (t, id) => deleteRow(t, id),
  deleteShared: (t, id) => deleteRow(t, id),
  count: async (t, f) => (await selectRows(t, f, { limit: 5000 })).length,
  countShared: async (t, f) => (await selectRows(t, f, { limit: 5000 })).length,
  sum: async (t, field, f) =>
    (await selectRows(t, f, { limit: 5000 })).reduce((s, r) => s + (Number(r[field]) || 0), 0),
  sumShared: async (t, field, f) =>
    (await selectRows(t, f, { limit: 5000 })).reduce((s, r) => s + (Number(r[field]) || 0), 0),
  avg: async (t, field, f) => {
    const rows = await selectRows(t, f, { limit: 5000 })
    return rows.length ? rows.reduce((s, r) => s + (Number(r[field]) || 0), 0) / rows.length : 0
  },
  avgShared: async (t, field, f) => {
    const rows = await selectRows(t, f, { limit: 5000 })
    return rows.length ? rows.reduce((s, r) => s + (Number(r[field]) || 0), 0) / rows.length : 0
  },
  increment: async (t, id, field, by = 1) => {
    const row = await getRow(t, id)
    if (!row) return null
    return updateRow(t, id, { [field]: (Number(row[field]) || 0) + by })
  },
  incrementShared: async (t, id, field, by = 1) => {
    const row = await getRow(t, id)
    if (!row) return null
    return updateRow(t, id, { [field]: (Number(row[field]) || 0) + by })
  },
  search: async (t, q, opts) => {
    const rows = await selectRows(t, {}, opts)
    const term = String(q || '').toLowerCase()
    return rows.filter((r) => JSON.stringify(r).toLowerCase().includes(term))
  },
  searchShared: async (t, q, opts) => {
    const rows = await selectRows(t, {}, opts)
    const term = String(q || '').toLowerCase()
    return rows.filter((r) => JSON.stringify(r).toLowerCase().includes(term))
  },
  subscribe: () => ({ unsubscribe: () => {} }),
  subscribeShared: () => ({ unsubscribe: () => {} }),
}


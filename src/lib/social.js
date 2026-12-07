import { db } from './db'

const GROUPS_COLLECTION = 'store_groups'

export const social = {
  async getOrCreateGroup({ name, key }) {
    if (key) {
      const existing = await db.selectShared(GROUPS_COLLECTION, { key }, { limit: 1 })
      if (existing && existing[0]) return existing[0]
    }

    const groupId = key || `group-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    return db.insertShared(
      GROUPS_COLLECTION,
      {
        id: groupId,
        name: name || 'مجموعة',
        key: key || groupId,
        members: [],
        createdAt: new Date().toISOString(),
      },
      groupId,
      { visibleTo: 'public' },
    )
  },

  async joinGroup(groupId, memberId = 'current-user') {
    if (!groupId) return null
    const group = await db.getShared(GROUPS_COLLECTION, groupId)
    if (!group) return null
    const members = Array.isArray(group.members) ? group.members : []
    if (!members.includes(memberId)) {
      members.push(memberId)
      return db.updateShared(GROUPS_COLLECTION, groupId, { members })
    }
    return group
  },
}

import { supabase } from './db'

export const storage = {
  async upload(file, fileName) {
    const ext = (fileName || file?.name || 'file.png').split('.').pop()
    const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

    const { error } = await supabase.storage.from('app-images').upload(path, file, {
      upsert: true,
    })
    if (error) throw error

    const { data } = supabase.storage.from('app-images').getPublicUrl(path)
    return { url: data.publicUrl, path }
  },
}


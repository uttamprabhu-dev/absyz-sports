import { supabase } from './supabaseClient'

function generatePasscode(length = 10) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}

export async function createUserAsAdmin({ username, role }) {
  const passcode = generatePasscode()
  const { error } = await supabase.from('users').insert({ username: username.trim(), passcode, role })
  if (error) throw error
  return { username: username.trim(), passcode, role }
}

export async function updateUser(id, patch) {
  const { data, error } = await supabase.from('users').update(patch).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function deleteUser(id) {
  const { error } = await supabase.from('users').delete().eq('id', id)
  if (error) throw error
}

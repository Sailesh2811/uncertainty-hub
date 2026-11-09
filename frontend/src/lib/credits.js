// Credits: balance, perk catalogue, history, and spending. Swallows nothing
// (the savedCode.js policy): a store that showed "0 credits" over a network
// error would look like the user had spent them.
import axios from 'axios'
import { authHeaders } from './auth.js'

export async function getCredits() {
  const res = await axios.get('/api/credits', { headers: await authHeaders() })
  return res.data
}

export async function unlockPerk(perk) {
  const res = await axios.post('/api/credits/unlock', { perk }, { headers: await authHeaders() })
  notifyCreditsChanged()
  return res.data
}

// The header's balance listens for this; anything that spends or earns
// credits in the page calls it so the number does not wait for a refocus.
const CHANGED = 'qcb:credits-changed'

export function notifyCreditsChanged() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGED))
}

export function onCreditsChanged(fn) {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(CHANGED, fn)
  return () => window.removeEventListener(CHANGED, fn)
}

// Presentation for the catalogue in credit_perks (0012). Keyed by the stored
// key, like badges.js: an unknown key renders nothing rather than a blank card.
export const PERKS = {
  'daily-ten': {
    title: 'Daily Ten',
    copy: 'Your daily review grows from five questions to ten, for good.',
  },
  'badge-contender': {
    title: 'Contender badge',
    copy: 'A badge on your dashboard wall that says you placed in a contest and spent the winnings.',
  },
}

export const REASONS = {
  contest_payout: 'Contest placing',
  unlock: 'Unlocked',
  purchase: 'Bought',
  tool_use: 'Used',
  content_unlock: 'Unlocked',
  review_reward: 'Daily review',
}

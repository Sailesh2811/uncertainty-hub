import { useCallback, useEffect, useState } from 'react'
import { getCatalogue, getMyBilling } from '../../lib/billing.js'

/**
 * What one more server-side code run costs this reader, in a sentence.
 *
 * The meter lives in the database (use_tool, migration 0017): a daily free
 * allowance, a larger one with Pro, then a credit debit per run. The Compiler
 * and notebook code blocks both draw on the `code-run` meter, so both show
 * this line beside their Run button. Without it a reader finds out about the
 * meter only when a run comes back as a 402.
 *
 * Billing off (no Razorpay keys) means nothing is metered, and the hook
 * returns no text at all rather than a line about an allowance that does not
 * apply. A failed load also returns no text: the line is a courtesy, and the
 * run itself still reports a refusal in the meter's own words.
 */

let cataloguePromise = null

function loadCatalogue() {
  if (!cataloguePromise) {
    cataloguePromise = getCatalogue().catch((err) => {
      cataloguePromise = null
      throw err
    })
  }
  return cataloguePromise
}

export function describeAllowance(meter, mine) {
  if (!meter || !mine) return null
  const used = mine.usage?.[meter.tool] || 0
  const cost = meter.cost || 0
  const creditWord = cost === 1 ? 'credit' : 'credits'
  if (mine.pro && meter.free_per_day_pro == null) {
    return { text: 'Pro: runs are not counted', freeLeft: null, tone: 'ok' }
  }
  const limit = mine.pro ? meter.free_per_day_pro : meter.free_per_day
  const left = Math.max(0, limit - used)
  if (left > 0) {
    return {
      text: `${left} of ${limit} free runs left today`,
      freeLeft: left,
      tone: left <= 2 ? 'warn' : 'ok',
    }
  }
  const balance = mine.balance ?? 0
  if (balance < cost) {
    return {
      text: `Free runs used today. A run costs ${cost} ${creditWord} and you have ${balance}.`,
      freeLeft: 0,
      tone: 'danger',
    }
  }
  return {
    text: `Free runs used today. Each run costs ${cost} ${creditWord} (balance ${balance}).`,
    freeLeft: 0,
    tone: 'warn',
  }
}

export function useRunAllowance(user, tool = 'code-run') {
  const [allowance, setAllowance] = useState(null)

  const refresh = useCallback(async () => {
    if (!user) {
      setAllowance(null)
      return
    }
    try {
      const cat = await loadCatalogue()
      if (!cat?.enabled) {
        setAllowance(null)
        return
      }
      const meter = (cat.meters || []).find((m) => m.tool === tool)
      if (!meter) {
        setAllowance(null)
        return
      }
      const mine = await getMyBilling()
      setAllowance(describeAllowance(meter, mine))
    } catch {
      setAllowance(null)
    }
  }, [user, tool])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a fetch on mount; the setState lands after an await
    refresh()
  }, [refresh])

  return { allowance, refresh }
}

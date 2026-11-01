// Billing: credit packs and Pro, through Razorpay Checkout.
//
// The server prices everything and checks every signature
// (backend/app/routes/billing.py); this module only opens Razorpay's window
// and hands back what it returns. Swallows nothing, the savedCode.js policy:
// a purchase that quietly failed must never look like one that went through.
//
// Razorpay's checkout.js is loaded on first purchase, not at module load, so
// the pricing page costs nothing extra until someone presses Buy.
import axios from 'axios'
import { authHeaders } from './auth.js'
import { BRAND_NAME } from './branding.js'

const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js'

// The price list is the same for everyone and changes by hand, rarely. The
// tutor dock, the Compiler's allowance line and the pricing page all ask for
// it, so one answer per page load is shared; a failure is not remembered.
let cataloguePromise = null

export function getCatalogue() {
  if (!cataloguePromise) {
    cataloguePromise = axios.get('/api/billing')
      .then((res) => res.data)
      .catch((err) => {
        cataloguePromise = null
        throw err
      })
  }
  return cataloguePromise
}

export async function getMyBilling() {
  const res = await axios.get('/api/billing/me', { headers: await authHeaders() })
  return res.data
}

export async function cancelPro() {
  const res = await axios.post('/api/billing/subscriptions/cancel', {}, { headers: await authHeaders() })
  return res.data
}

let checkoutPromise = null

function loadCheckout() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay)
  if (!checkoutPromise) {
    checkoutPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = CHECKOUT_SRC
      s.async = true
      s.onload = () => resolve(window.Razorpay)
      s.onerror = () => { checkoutPromise = null; reject(new Error('Could not load Razorpay. Check your connection and try again.')) }
      document.head.appendChild(s)
    })
  }
  return checkoutPromise
}

// Opens the checkout window and settles with Razorpay's success payload.
// Rejects with `dismissed: true` when the reader closes the window, so the
// page can say nothing rather than show an error for a choice.
async function openCheckout(options) {
  const Razorpay = await loadCheckout()
  return new Promise((resolve, reject) => {
    const rzp = new Razorpay({
      ...options,
      name: BRAND_NAME,
      // Razorpay wants a literal colour; read the token rather than copy it.
      theme: { color: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || undefined },
      handler: resolve,
      modal: { ondismiss: () => reject(Object.assign(new Error('Payment window closed.'), { dismissed: true })) },
    })
    rzp.on('payment.failed', (resp) => reject(new Error(resp?.error?.description || 'The payment did not go through.')))
    rzp.open()
  })
}

export async function buyPack(pack, user) {
  const headers = await authHeaders()
  const { data: order } = await axios.post('/api/billing/orders', { pack }, { headers })
  const paid = await openCheckout({
    key: order.key_id,
    order_id: order.order_id,
    amount: order.amount_paise,
    currency: order.currency,
    description: `${order.credits} credits`,
    prefill: { email: user?.email || '' },
  })
  const { data } = await axios.post('/api/billing/orders/verify', paid, { headers: await authHeaders() })
  return data
}

export async function startPro(plan, user) {
  const headers = await authHeaders()
  const { data: sub } = await axios.post('/api/billing/subscriptions', { plan }, { headers })
  const paid = await openCheckout({
    key: sub.key_id,
    subscription_id: sub.subscription_id,
    description: plan === 'pro-yearly' ? 'Pro, yearly' : 'Pro, monthly',
    prefill: { email: user?.email || '' },
  })
  const { data } = await axios.post('/api/billing/subscriptions/verify', paid, { headers: await authHeaders() })
  return data
}

/** Paise to a rupee string: 29900 -> "₹299". */
export function rupees(paise) {
  const r = paise / 100
  return `₹${r.toLocaleString('en-IN', { maximumFractionDigits: r % 1 ? 2 : 0 })}`
}

// Presentation for tool_meters (0015), keyed by the stored tool key.
export const METERS = {
  'code-run': { title: 'Code runs', unit: 'run', where: 'Compiler and notebook code blocks' },
  'coursework-run': { title: 'Coursework runs', unit: 'run', where: 'Project code tracks and assessment code questions' },
  tutor: { title: 'Tutor messages', unit: 'message', where: 'Sindhu, the lesson tutor' },
}

export const PLAN_LABELS = {
  'pro-monthly': { title: 'Pro monthly', per: 'a month' },
  'pro-yearly': { title: 'Pro yearly', per: 'a year' },
}

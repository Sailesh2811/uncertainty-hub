/**
 * The 3D labs are Pro, or bought one at a time with credits (migration 0017).
 *
 * A lab is its own page entry, outside the SPA, so it cannot use the app's
 * auth module. It reads the session supabase-js keeps in localStorage, asks
 * /api/entitlements, and boots only if the lab is open to this account.
 * Anything else (signed out, an expired token, a lab not bought) hands over
 * to /labs/<key> in the SPA, where RequireAuth signs the reader in and
 * LabHandoff draws the unlock card or hops back here.
 *
 * The models ship as static files, so this is a gate on the page, not on the
 * bytes; the API's entitlement check is the authority it asks.
 */

const HOP_KEY = "qcb-lab-hop";

function storedToken(): string | null {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  if (!url) return null;
  try {
    const ref = new URL(url).hostname.split(".")[0];
    const raw = window.localStorage.getItem(`sb-${ref}-auth-token`);
    if (!raw) return null;
    const session = JSON.parse(raw) as { access_token?: string; expires_at?: number };
    if (!session.access_token) return null;
    // A token past its expiry would be refused; the SPA refreshes it.
    if (session.expires_at && session.expires_at * 1000 < Date.now() + 10_000) return null;
    return session.access_token;
  } catch {
    return null;
  }
}

/** True if the SPA handed over to this lab a moment ago, so sending the reader
 * back would loop. */
function justHopped(key: string): boolean {
  try {
    const raw = window.sessionStorage.getItem(HOP_KEY);
    if (!raw) return false;
    const [hopKey, at] = raw.split(":");
    return hopKey === key && Date.now() - Number(at) < 15_000;
  } catch {
    return false;
  }
}

function showMessage(container: HTMLElement, text: string) {
  container.replaceChildren();
  const p = document.createElement("p");
  p.textContent = text;
  p.style.cssText = "font: 16px 'Sofia Sans', system-ui, sans-serif; padding: 48px 16px; text-align: center;";
  const a = document.createElement("a");
  a.href = "/labs";
  a.textContent = "Back to the labs";
  a.style.cssText = "display: block; margin-top: 12px;";
  p.appendChild(a);
  container.appendChild(p);
}

/** Resolves true when the lab may boot. Otherwise it has navigated away or
 * drawn a message in `container`, and resolves false. */
export async function gateLab(key: string, container: HTMLElement): Promise<boolean> {
  const back = () => {
    if (justHopped(key)) {
      showMessage(container, "We could not confirm your access to this lab just now. Refresh to try again.");
    } else {
      window.location.replace(`/labs/${key}`);
    }
    return false;
  };

  const token = storedToken();
  if (!token) return back();

  try {
    const res = await fetch("/api/entitlements", { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return back();
    const ent = (await res.json()) as { all_access?: boolean; unlocks?: { lab?: string[] } };
    if (ent.all_access || ent.unlocks?.lab?.includes(key)) return true;
    return back();
  } catch {
    return back();
  }
}

/** Called by the SPA just before it hands a reader over to a lab page. */
export function markLabHop(key: string) {
  try {
    window.sessionStorage.setItem(HOP_KEY, `${key}:${Date.now()}`);
  } catch {
    // Storage blocked: the gate falls back to sending the reader to /labs.
  }
}

import { useEffect, useState } from "react";
import { Check, LoaderCircle, Package, Save, Store } from "lucide-react";
import { apiRequest } from "@/lib/api";

const defaults = { storeName: "Dashboard Store", supportEmail: "", lowStockThreshold: 5 };

function SettingsPage() {
  const [settings, setSettings] = useState(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/settings")
      .then((result) => { if (active) setSettings({ ...defaults, ...result.settings }); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function update(key, value) {
    setSettings((current) => ({ ...current, [key]: value }));
    setSaved(false);
  }

  async function saveSettings(event) {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      const result = await apiRequest("/settings", {
        method: "PATCH",
        body: JSON.stringify(settings),
      });
      setSettings({ ...defaults, ...result.settings });
      setSaved(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "mt-1.5 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20";
  const cardClass = "rounded-2xl border border-border bg-card p-5 shadow-sm md:p-6";

  return (
    <main className="mx-auto w-full max-w-5xl p-5 md:p-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Workspace</p>
          <h1 className="text-2xl font-semibold tracking-tight">System settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage your store profile and inventory alerts.</p>
        </div>
        <button className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50" disabled={loading || saving} form="system-settings-form" type="submit">
          {saving ? <LoaderCircle className="animate-spin" size={16} /> : saved ? <Check size={16} /> : <Save size={16} />}
          {saving ? "Saving…" : saved ? "Saved" : "Save settings"}
        </button>
      </div>

      {error && <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      {loading ? <p className="py-12 text-center text-sm text-muted-foreground">Loading settings…</p> : (
        <form className="space-y-4" id="system-settings-form" onSubmit={saveSettings}>
          <section className={cardClass}>
            <div className="mb-5 flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-foreground"><Store size={18} /></span>
              <div><h2 className="text-sm font-semibold">Store profile</h2><p className="mt-1 text-xs text-muted-foreground">These details identify the business managed in this dashboard.</p></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-medium text-foreground">Store name
                <input className={inputClass} maxLength={100} onChange={(event) => update("storeName", event.target.value)} required value={settings.storeName} />
              </label>
              <label className="block text-xs font-medium text-foreground">Support email
                <input className={inputClass} onChange={(event) => update("supportEmail", event.target.value)} placeholder="support@example.com" type="email" value={settings.supportEmail} />
              </label>
            </div>
          </section>

          <section className={cardClass}>
            <div className="mb-5 flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-foreground"><Package size={18} /></span>
              <div><h2 className="text-sm font-semibold">Inventory alerts</h2><p className="mt-1 text-xs text-muted-foreground">Set the stock level at which products should be flagged as low.</p></div>
            </div>
            <div className="max-w-sm">
              <label className="block text-xs font-medium text-foreground" htmlFor="low-stock-threshold">Low stock threshold
                <div className="mt-1.5 flex h-10 items-center rounded-lg border border-border bg-background focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
                  <input className="h-full w-full rounded-lg bg-transparent px-3 text-sm text-foreground outline-none" id="low-stock-threshold" max="100000" min="0" onChange={(event) => update("lowStockThreshold", Number(event.target.value))} required type="number" value={settings.lowStockThreshold} />
                  <span className="pr-3 text-xs text-muted-foreground">units</span>
                </div>
              </label>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">Products at or below this quantity are marked “Low stock” on the Products page.</p>
            </div>
          </section>
        </form>
      )}
    </main>
  );
}

export default SettingsPage;

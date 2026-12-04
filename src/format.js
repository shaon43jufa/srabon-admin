const DAY = 86400000;

export function ago(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.round(diff / 60000)} min ago`;
  if (diff < DAY) return `${Math.round(diff / 3600000)} h ago`;
  if (diff < 7 * DAY) return `${Math.round(diff / DAY)} d ago`;
  return dateShort(iso);
}

export function dateShort(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function dateTime(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

// For <input type="datetime-local">
export function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function slugify(text) {
  return text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

export function money(amount, currency = "USD") {
  if (amount === null || amount === undefined || amount === "") return "—";
  const n = Number(amount);
  const text = n.toLocaleString("en-US", { maximumFractionDigits: Number.isInteger(n) ? 0 : 2 });
  return currency === "BDT" ? `৳${text}` : `$${text}`;
}

/** A form value for the API: datetime-local text → ISO, empty → null. */
export function fromLocalInput(value) {
  return value ? new Date(value).toISOString() : null;
}

const STATE_LABELS = {
  draft: "Draft", pending: "Proposed", proposed: "Proposed", approved: "Approved", rejected: "Rejected",
  cancelled: "Cancelled", deleted: "Deleted", upcoming: "Upcoming", open_call: "Open call", judging: "Judging",
  showing: "Showing", past: "Past", live: "Live", ended: "Ended", accepted: "Accepted", withdrawn: "Withdrawn",
};
/** Gallery phases and states in plain words. */
export const stateLabel = (s) => STATE_LABELS[s] || s;

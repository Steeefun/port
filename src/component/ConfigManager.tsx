import { useState, useEffect, useCallback } from "react";

const API = import.meta.env.VITE_API_URL ?? "https://api.steefun.com";

const PRESETS = [
  { label: "Website URL",      value: "https://" },
  { label: "WiFi Credentials", value: "WIFI:T:WPA;S:;P:;;" },
  { label: "Phone Number",     value: "tel:+" },
  { label: "Email",            value: "mailto:" },
  { label: "vCard",            value: "BEGIN:VCARD\nVERSION:3.0\nFN:\nORG:\nTEL:\nEMAIL:\nURL:\nEND:VCARD" },
  { label: "vCalendar",        value: "BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:\nDTSTART:\nDTEND:\nLOCATION:\nDESCRIPTION:\nEND:VEVENT\nEND:VCALENDAR" },
  { label: "Plain Text",       value: "" },
];

export default function ConfigManager() {
  const [authorized, setAuthorized] = useState<boolean | null>(null); // null = checking
  const [targ, setTarg] = useState("qr");
  const [current, setCurrent] = useState("");
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");

  // Check cookie validity on mount
  useEffect(() => {
    fetch(`${API}/verify-token/`, { credentials: "include" })
      .then((r) => setAuthorized(r.ok))
      .catch(() => setAuthorized(false));
  }, []);

  // Load current target once authorized
  useEffect(() => {
    if (!authorized) return;
    fetch(`${API}/target/?target=${targ}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => { setTarg(d.target), setCurrent(d.value); setInput(d.value); })
      .catch(() => setError("Could not reach server."));
  }, [authorized,targ])

  const save = useCallback(async () => {
    setStatus("saving");
    setError("");
    try {
      const r = await fetch(`${API}/target/`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: targ, value: input }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Unknown error");
      setCurrent(d.value);
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch (e: any) {
      setError(e.message);
      setStatus("error");
    }
  }, [input]);

  // Render nothing while checking or if not authorized
  if (!authorized) return null;

  return (
    <main style={{ maxWidth: 520, margin: "60px auto", padding: "0 16px", marginBottom:200 }}>
      <h2>Config Manager</h2>

	  <p style={{ fontSize: 13, color: "var(--text)", marginBottom: 24 }}>
        Current target:<br/>
		<input
		  contentEditable
		  value={targ}
		  onChange={(e) => setTarg(e.target.value)}
		  style={{ width: `${Math.max(targ.length + 2, 4)}ch`, textAlign: "center", marginBottom:6 }}
		  />
		<br/>
		<button
		  className="cursor-target btn-eva"
	   	  onClick={async () => {
			const res = await fetch(`${API}/target/`, {
			  method: "DELETE",
  			  credentials: "include",
  			  headers: { "Content-Type": "application/json" },
  			  body: JSON.stringify({ "target": targ }),
  			});
  			if (res.ok) {
			  setTarg('')
			}
		  }}
  		  style={{ fontSize: 12, padding: "4px 10px", flex: "0 0 calc(25% - 8px)" }}
		>
		  Drop Target
		</button>
      </p>
      <p style={{ fontSize: 13, color: "var(--text)", marginBottom: 24 }}>
        Currently pointing to:{" "}
        <code className="cursor-target" style={{ background: "var(--slate)", color: "var(--red-hi)", padding: "2px 6px", borderRadius: 4 }}>{current || "—"}</code>
      </p>

	  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12, justifyContent: "center" }}>
        {PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => setInput(p.value)}
            className="cursor-target btn-cyb"
            style={{ fontSize: 12, padding: "4px 10px", flex: "0 0 calc(25% - 8px)" }}
          >
            {p.label}
          </button>
        ))}
      </div>

	  <style>{`
	  	  .qrr-textarea::placeholder {
			  color: var(--red-hi);
	  	  }
	 `}</style>
      <textarea className="cursor-target qrr-textarea"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={4}
        placeholder="Enter URL, WIFI:..., tel:+1..., plain text, etc."
        style={{ width: "100%", boxSizing: "border-box", padding: "10px 12px", fontSize: 14, borderRadius: 8, border: "1px solid var(--text)", color: "var(--red-hi)", fontFamily: "monospace", resize: "vertical" }}
      />

	  <button
        onClick={save}
        disabled={status === "saving" || !input.trim()}
        className="cursor-target btn-eva"
        style={{ marginTop: 10, width: "25%", padding: "10px 0", fontSize: 15, fontWeight: 600, cursor: "pointer" }}
      >
        {status === "saving" ? "Saving…" : status === "saved" ? "✓ Saved" : "Update Target"}
      </button>

      {error && <p style={{ color: "var(--red)", fontSize: 13, marginTop: 8 }}>{error}</p>}

      {input.startsWith("WIFI:") && (
        <p style={{ fontSize: 12, color: "var(--text)", marginTop: 12, lineHeight: 1.6 }}>
          <strong>WiFi format:</strong> <code style={{ background: "var(--slate)", color: "var(--red-hi)", padding: "2px 6px", borderRadius: 4, border: "1px solid var(--text)" }}>WIFI:T:WPA;S:YourSSID;P:YourPassword;;</code>
        </p>
      )}
    </main>
  );
}

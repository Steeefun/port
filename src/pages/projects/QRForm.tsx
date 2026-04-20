import { useState, useRef } from "react";

// ── Config ────────────────────────────────────────────────────────────────────

const backend_ip = import.meta.env.VITE_BACKEND_IP;
const API_URL = backend_ip + "/get-qr/";

// ── Component ─────────────────────────────────────────────────────────────────

export default function QRForm() {
  const [text, setText] = useState("");
  const [fgColor, setFgColor] = useState("#000000");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [image, setImage] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setQrUrl(null);
    setErrorMsg("");

    try {
      const body = new FormData();
      body.append("text", text);
      body.append("fg_color", fgColor);
      body.append("bg_color", bgColor);
      if (image) body.append("image", image);

      const res = await fetch(API_URL, { method: "POST", body });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || `Server responded with ${res.status}`);
      }

      const blob = await res.blob();
      setQrUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob); });
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
    }
  };

  return (
    <div style={{ maxWidth: 440, margin: "0 auto", padding: "2rem" }}>
      <style>{styles}</style>

      <h2 className="qr-heading">QR Code Generator</h2>

      <form className="qr-form" onSubmit={handleSubmit}>

        {/* Text input */}
        <div className="qr-field">
          <label className="qr-label" htmlFor="text">Text to encode</label>
          <input
            className="cursor-target qr-input"
            id="text"
            type="text"
            placeholder="https://example.com"
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
          />
        </div>

        {/* Color pickers */}
        <div className="qr-color-row">
          <div className="qr-field">
            <label className="qr-label" htmlFor="fg_color">Foreground</label>
            <div className="cursor-target qr-color-wrap">
              <input
                id="fg_color"
                type="color"
                value={fgColor}
                onChange={(e) => setFgColor(e.target.value)}
                className="qr-color-picker"
              />
              <span className="qr-color-hex">{fgColor}</span>
			</div>
          </div>

          <div className="qr-field">
            <label className="qr-label" htmlFor="bg_color">Background</label>
            <div className="cursor-target qr-color-wrap">
              <input
                id="bg_color"
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="qr-color-picker"
              />
              <span className="qr-color-hex">{bgColor}</span>
            </div>
          </div>
        </div>

        {/* Image upload */}
        <div className="qr-field">
          <label className="qr-label">
            Embed image <span className="qr-optional">(optional)</span>
          </label>
          <div
            className="cursor-target qr-dropzone"
            onClick={() => fileRef.current?.click()}
          >
            {image ? (
              <span className="qr-filename">{image.name}</span>
            ) : (
              <span className="qr-drop-hint">Click to upload an image</span>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={(e) => setImage(e.target.files?.[0] ?? null)}
            />
          </div>
          {image && (
            <button
              type="button"
              className="cursor-target qr-clear"
              onClick={() => { setImage(null); if (fileRef.current) fileRef.current.value = ""; }}
            >
              Remove image
            </button>
          )}
        </div>

        <button className="cursor-target qr-button" type="submit" disabled={status === "loading"}>
          {status === "loading" ? "Submitting…" : "Generate QR"}
        </button>
      </form>

      {/* QR result */}
      {status === "success" && qrUrl && (
        <div className="cursor-target qr-result qr-success">
          <p className="qr-result-heading">Your QR code:</p>
          <img src={qrUrl} alt="Generated QR code" className="qr-image" />
          <a className="cursor-target qr-download" href={qrUrl} download="qr.png">Download</a>
        </div>
      )}

      {/* Error */}
      {status === "error" && (
        <p className="qr-result qr-error">{errorMsg}</p>
      )}
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = `
.qr-heading {
  font-size: 48px;
  font-weight: 500;
  margin: 0 0 1.5rem;
}

.qr-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.qr-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.qr-label {
  font-size: 16px;
  font-weight: 500;
  color: var(--secondary-hi);
}

.qr-optional {
  font-weight: 400;
  color: var(--muted);
}

.qr-input {
  padding: 8px 12px;
  font-size: 14px;
  border: 1px solid var(--text);
  border-radius: 6px;
  background: var(--slate);
  color: var(--red-hi);
  outline: none;
  transition: border-color 0.15s;
  width: 100%;
  text-shadow: initial;
}

.qr-input::placeholder {
	color: var(--red-hi);
};

.qr-input:focus {
  border-color: var(--blue);
  box-shadow: 0 0 0 3px rgba(99,102,241,0.12);
}

.qr-color-row {
  display: flex;
  gap: 16px;
}

.qr-color-row .qr-field { flex: 1; }

.qr-color-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  border: 1px solid var(--text);
  border-radius: 6px;
  background: var(--slate);
  text-shadow: initial;
}

.qr-color-picker {
  width: 28px;
  height: 28px;
  border: none;
  padding: 0;
  background: none;
  cursor: pointer;
  border-radius: 4px;
}

.qr-color-hex {
  font-size: 13px;
  font-family: ui-monospace, monospace;
  color: var(--red-hi);
}

.qr-dropzone {
  border: 1px dashed var(--text);
  border-radius: 6px;
  padding: 14px;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}

.qr-dropzone:hover {
  border-color: var(--secondary-hi);
  background: var(--text-hi);
}

.qr-drop-hint { font-size: 13px; color: var(--text); }
.qr-filename  { font-size: 13px; color: var(--red-hi); font-family: ui-monospace, monospace; }

.qr-clear {
  align-self: flex-start;
  background: none;
  border: none;
  font-size: 12px;
  color: var(--muted);
  cursor: pointer;
  padding: 0;
  text-decoration: underline;
}
.qr-clear:hover { color: var(--red); }

.qr-button {
  margin-top: 4px;
  padding: 9px 18px;
  font-size: 14px;
  font-weight: 500;
  background: var(--tertiary);
  color: var(--text-hi);
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
  align-self: center;
}

.qr-button:hover:not(:disabled) {
	color: var(--ink-lo);
    border-color: var(--blue);
   	background: var(--secondary-hi);
}
.qr-button:disabled { opacity: 0.6; cursor: not-allowed; }

.qr-result {
  margin-top: 20px;
  border-radius: 6px;
  padding: 12px 16px;
  font-size: 13px;
}

.qr-image {
  display: block;
  margin: 8px auto 12px;
  max-width: 200px;
  width: 100%;
  border-radius: 6px;
  border: 1px solid var(--text);
}

.qr-download {
  display: inline-block;
  font-size: 13px;
  color: var(--secondary-lo);
  text-decoration: underline;
  cursor: pointer;
}

.qr-success { background: var(--text-hi) }
.qr-error   { background: var(--text-hi); color: var(--red); }

.qr-result-heading {
  font-weight: 500;
  color: var(--secondary-lo);
  margin: 0 0 10px;
}
`;

import { useState, useRef, useEffect } from "react";

interface BarcodeScannerProps {
  onDetected: (upc: string) => void;
  onClose: () => void;
}

// Live scanning requires a secure context (HTTPS or localhost)
const canLiveScan = () =>
  typeof window !== "undefined" &&
  window.isSecureContext &&
  !!navigator.mediaDevices?.getUserMedia;

// Image decoding: BarcodeDetector works on HTTP, @zxing fallback needs secure context
const canDecodeImage = () =>
  typeof window !== "undefined" &&
  ("BarcodeDetector" in window || window.isSecureContext);

const DECODE_TIMEOUT_MS = 10_000;

async function decodeImageFile(file: File): Promise<string | null> {
  const url = URL.createObjectURL(file);

  // BarcodeDetector — native Chrome/Edge, works on HTTP
  if ("BarcodeDetector" in window) {
    try {
      const img = new Image();
      img.src = url;
      await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = rej; });
      const detector = new (window as unknown as { BarcodeDetector: new (opts: object) => { detect: (img: HTMLImageElement) => Promise<{ rawValue: string }[]> } }).BarcodeDetector({
        formats: ["ean_13", "upc_a", "upc_e"],
      });
      const barcodes = await detector.detect(img);
      const match = barcodes.find((b) => /^\d{8,14}$/.test(b.rawValue));
      return match?.rawValue ?? null;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // @zxing/browser — secure context only
  // Revoke the object URL only after ZXing finishes loading it, not on timeout.
  const { BrowserMultiFormatReader } = await import("@zxing/browser");
  const codeReader = new BrowserMultiFormatReader();
  const decodePromise = codeReader.decodeFromImageUrl(url);
  void decodePromise.finally(() => URL.revokeObjectURL(url));

  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error("Timed out")), DECODE_TIMEOUT_MS)
  );

  const result = await Promise.race([decodePromise, timeoutPromise]);
  const text = result.getText();
  return /^\d{8,14}$/.test(text) ? text : null;
}

export function BarcodeScanner({ onDetected, onClose }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const useLive = canLiveScan();
  const useCapture = !useLive && canDecodeImage();

  const [liveStatus, setLiveStatus] = useState<"loading" | "scanning" | "error">("loading");
  const [liveError, setLiveError] = useState("");
  const [captureStatus, setCaptureStatus] = useState<"idle" | "decoding" | "error">("idle");
  const [captureError, setCaptureError] = useState("");

  // Live scanning (secure context only)
  useEffect(() => {
    if (!useLive) return;

    let stopped = false;
    let controls: { stop: () => void } | null = null;

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw Object.assign(new Error("Camera not available in this browser or context. Try HTTPS."), { name: "NotSupportedError" });
        }
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        if (stopped) return;
        const codeReader = new BrowserMultiFormatReader();
        setLiveStatus("scanning");
        controls = await codeReader.decodeFromConstraints(
          { video: { facingMode: { ideal: "environment" } } },
          videoRef.current!,
          (result) => {
            if (!result || stopped) return;
            const text = result.getText();
            if (/^\d{8,14}$/.test(text)) {
              stopped = true;
              controls?.stop();
              onDetected(text);
            }
          }
        );
      } catch (err) {
        if (stopped) return;
        const e = err as DOMException;
        if (e.name === "NotAllowedError") setLiveError("Camera permission denied");
        else if (e.name === "NotFoundError") setLiveError("No camera found");
        else if (e.name === "NotSupportedError" || (err as Error).message?.includes("mediaDevices"))
          setLiveError("Camera not available. Try accessing via HTTPS.");
        else setLiveError((err as Error).message || "Failed to start camera");
        setLiveStatus("error");
      }
    }

    void start();
    return () => { stopped = true; controls?.stop(); };
  }, [useLive, onDetected]);

  function resetCapture() {
    setCaptureStatus("idle");
    setCaptureError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCaptureStatus("decoding");
    setCaptureError("");
    try {
      const upc = await decodeImageFile(file);
      if (upc) {
        onDetected(upc);
      } else {
        setCaptureError("No barcode found — try a clearer photo.");
        setCaptureStatus("error");
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    } catch (err) {
      const msg = err instanceof Error && err.message === "Timed out"
        ? "Scan timed out — try a clearer photo."
        : "No barcode found — try a clearer photo.";
      setCaptureError(msg);
      setCaptureStatus("error");
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="scanner-overlay">
      <div className="scanner-header">
        <span className="scanner-title">Scan barcode</span>
        <button className="scanner-close" onClick={onClose} aria-label="Close scanner">✕</button>
      </div>

      <div className="scanner-body">
        {/* Live scanning — HTTPS/localhost only */}
        {useLive && (
          <>
            <video ref={videoRef} className="scanner-video" autoPlay muted playsInline />
            {liveStatus === "scanning" && <div className="scanner-reticle" />}
            {liveStatus === "loading" && <div className="scanner-status">Starting camera…</div>}
            {liveStatus === "error" && <div className="scanner-status scanner-error">{liveError}</div>}
          </>
        )}

        {/* Photo capture — HTTP fallback, uses BarcodeDetector or @zxing */}
        {useCapture && (
          <div className="scanner-capture">
            <p className="scanner-capture-hint">
              Take a photo of the barcode on the game box.
            </p>
            <label className="btn-primary scanner-capture-btn">
              {captureStatus === "decoding" ? "Scanning…" : "Take Photo"}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: "none" }}
                onChange={handleFileChange}
                disabled={captureStatus === "decoding"}
              />
            </label>
            {captureStatus === "error" && (
              <>
                <p className="scanner-capture-error">{captureError}</p>
                <button className="btn-secondary scanner-retry-btn" onClick={resetCapture}>
                  Try again
                </button>
              </>
            )}
          </div>
        )}

        {/* No supported method available */}
        {!useLive && !useCapture && (
          <div className="scanner-capture">
            <p className="scanner-capture-hint">
              Barcode scanning requires HTTPS or a modern browser.{"\n\n"}
              Try adding this app to your Home Screen, or access it via HTTPS.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

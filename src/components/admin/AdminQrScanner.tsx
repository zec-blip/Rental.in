"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { IconCamera, IconKeyboard, IconRefresh, IconUpload } from "@/components/admin/AdminIcons";

type ScanMode = "camera" | "upload" | "manual";

export function AdminQrScanner({
  onSubmitCode,
  busy = false,
}: {
  onSubmitCode: (code: string) => Promise<void> | void;
  busy?: boolean;
}) {
  const [mode, setMode] = useState<ScanMode>("camera");
  const [manualInput, setManualInput] = useState("");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [cameraActive, setCameraActive] = useState(false);

  const scannerRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
  } | null>(null);
  const lastDecodedRef = useRef<{ text: string; at: number }>({ text: "", at: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stopCamera = useCallback(async () => {
    const inst = scannerRef.current;
    scannerRef.current = null;
    if (!inst) return;
    try {
      await inst.stop();
    } catch {
      // ignore if already stopped
    }
    try {
      inst.clear();
    } catch {
      // ignore
    }
  }, []);

  const handleDecoded = useCallback(
    (decodedText: string) => {
      const clean = decodedText.trim();
      if (!clean) return;
      const now = Date.now();
      // Debounce identical scan within 2.5s
      if (lastDecodedRef.current.text === clean && now - lastDecodedRef.current.at < 2500) {
        return;
      }
      lastDecodedRef.current = { text: clean, at: now };
      void onSubmitCode(clean);
    },
    [onSubmitCode]
  );

  useEffect(() => {
    if (mode !== "camera") {
      void stopCamera();
      return;
    }

    let cancelled = false;

    const start = async () => {
      setCameraError(null);
      if (typeof window === "undefined") return;

      const isLocal =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";
      if (!window.isSecureContext && !isLocal) {
        setCameraError(
          "Kamera membutuhkan koneksi HTTPS. Silakan gunakan tab Upload Foto atau Manual."
        );
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          "Browser ini tidak mendukung akses kamera langsung. Gunakan tab Upload Foto."
        );
        return;
      }

      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
        if (cancelled) return;

        const container = document.getElementById("admin-qr-reader");
        if (!container) return;
        container.innerHTML = "";

        const scanner = new Html5Qrcode("admin-qr-reader", {
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          useBarCodeDetectorIfSupported: true,
          verbose: false,
        });
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: facing },
          {
            fps: 25,
            aspectRatio: 1,
            disableFlip: false,
            videoConstraints: {
              facingMode: facing,
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
          },
          (text) => handleDecoded(text),
          () => {
            // ignore frame decode miss
          }
        );

        if (!cancelled) {
          setCameraActive(true);
        } else {
          await stopCamera();
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/permission|denied|notallowed/i.test(msg)) {
          setCameraError(
            "Izin kamera ditolak. Aktifkan izin kamera di pengaturan browser, atau gunakan tab Upload Foto."
          );
        } else {
          setCameraError(
            "Kamera tidak dapat dibuka di perangkat ini. Gunakan tab Upload Foto atau Manual."
          );
        }
        setCameraActive(false);
      }
    };

    void start();

    return () => {
      cancelled = true;
      void stopCamera();
    };
  }, [mode, facing, handleDecoded, stopCamera]);

  const decodeFile = async (file: File) => {
    setUploadError(null);
    setUploadBusy(true);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const holderId = "admin-qr-file-holder";
      let holder = document.getElementById(holderId);
      if (!holder) {
        holder = document.createElement("div");
        holder.id = holderId;
        holder.style.display = "none";
        document.body.appendChild(holder);
      }
      const scanner = new Html5Qrcode(holderId);
      const result = await scanner.scanFile(file, false);
      try {
        scanner.clear();
      } catch {
        // ignore
      }
      handleDecoded(result);
    } catch {
      setUploadError(
        "QR tidak terbaca di foto ini. Pastikan kode QR terlihat jelas, tidak buram, dan cukup cahaya."
      );
    } finally {
      setUploadBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Mode selector tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#232A38] bg-[#121722] p-1.5">
        <button
          type="button"
          onClick={() => setMode("camera")}
          className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition-colors ${
            mode === "camera"
              ? "bg-[#38BDF8] text-[#0B0F17]"
              : "text-slate-300 hover:bg-white/5"
          }`}
        >
          <IconCamera size={16} />
          <span>Kamera</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setCameraActive(false);
            setMode("upload");
          }}
          className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition-colors ${
            mode === "upload"
              ? "bg-[#38BDF8] text-[#0B0F17]"
              : "text-slate-300 hover:bg-white/5"
          }`}
        >
          <IconUpload size={16} />
          <span>Upload Foto</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setCameraActive(false);
            setMode("manual");
          }}
          className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition-colors ${
            mode === "manual"
              ? "bg-[#38BDF8] text-[#0B0F17]"
              : "text-slate-300 hover:bg-white/5"
          }`}
        >
          <IconKeyboard size={16} />
          <span>Manual</span>
        </button>
      </div>

      {/* 1. Live Camera */}
      {mode === "camera" && (
        <div className="space-y-3 rounded-2xl border border-[#232A38] bg-[#121722] p-4">
          {cameraError ? (
            <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-center">
              <p className="text-xs font-bold leading-relaxed text-amber-200">{cameraError}</p>
              <button
                type="button"
                onClick={() => setMode("upload")}
                className="cursor-pointer rounded-xl bg-[#FFD60A] px-4 py-2 text-xs font-extrabold text-[#0B0F17]"
              >
                Pindah ke Upload Foto
              </button>
            </div>
          ) : (
            <>
              <div className="relative mx-auto aspect-square w-full max-w-[340px] overflow-hidden rounded-2xl border border-white/10 bg-[#0B0F17]">
                <style>{`
                  #admin-qr-reader #qr-shaded-region { display: none !important; }
                  #admin-qr-reader video { width: 100% !important; height: 100% !important; object-fit: cover !important; }
                `}</style>
                <div id="admin-qr-reader" className="h-full w-full" />
                {/* Framing reticle overlay */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="relative h-56 w-56 rounded-2xl">
                    <span className="absolute top-0 left-0 h-7 w-7 rounded-tl-xl border-t-4 border-l-4 border-[#FFD60A]" />
                    <span className="absolute top-0 right-0 h-7 w-7 rounded-tr-xl border-t-4 border-r-4 border-[#FFD60A]" />
                    <span className="absolute bottom-0 left-0 h-7 w-7 rounded-bl-xl border-b-4 border-l-4 border-[#FFD60A]" />
                    <span className="absolute right-0 bottom-0 h-7 w-7 rounded-br-xl border-r-4 border-b-4 border-[#FFD60A]" />
                  </div>
                </div>
                {!cameraActive && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0B0F17]/80 text-xs font-bold text-slate-300">
                    Membuka kamera...
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <p className="text-[11px] font-medium text-slate-400">
                  Arahkan kode QR pelanggan ke dalam bingkai kuning.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setFacing((prev) => (prev === "environment" ? "user" : "environment"))
                  }
                  className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-bold text-white hover:bg-white/10"
                >
                  <IconRefresh size={14} />
                  <span>Ganti Kamera</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* 2. Upload / Drag Photo */}
      {mode === "upload" && (
        <div className="space-y-3 rounded-2xl border border-[#232A38] bg-[#121722] p-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const f = e.dataTransfer.files?.[0];
              if (f) void decodeFile(f);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-12 text-center transition-colors ${
              dragActive
                ? "border-[#38BDF8] bg-[#38BDF8]/10"
                : "border-white/15 bg-[#0B0F17]/70 hover:border-[#38BDF8]/60"
            }`}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#38BDF8]/15 text-[#38BDF8]">
              <IconUpload size={22} />
            </span>
            <p className="text-sm font-extrabold text-white">
              {uploadBusy ? "Membaca kode QR..." : "Pilih atau seret foto QR ke sini"}
            </p>
            <p className="text-xs text-slate-400">
              Format JPG, PNG, atau WebP. Akan diperiksa otomatis.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void decodeFile(f);
                e.target.value = "";
              }}
            />
          </div>

          {uploadError && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-300">
              {uploadError}
            </p>
          )}
        </div>
      )}

      {/* 3. Manual Input */}
      {mode === "manual" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!manualInput.trim()) return;
            void onSubmitCode(manualInput.trim());
            setManualInput("");
          }}
          className="space-y-3 rounded-2xl border border-[#232A38] bg-[#121722] p-4"
        >
          <label htmlFor="manual-qr-input" className="block text-xs font-bold text-slate-300">
            Kode Booking atau Order ID Tal.Food
          </label>
          <input
            id="manual-qr-input"
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Contoh: K2Z3FEPGMBPCTU atau TF-261226-TKFX"
            className="h-11 w-full rounded-xl border border-[#232A38] bg-[#0B0F17] px-3.5 font-mono text-sm text-white placeholder:text-slate-600 outline-none focus:border-[#FFD60A]"
          />
          <button
            type="submit"
            disabled={busy || !manualInput.trim()}
            className="h-11 w-full cursor-pointer rounded-xl bg-[#FFD60A] text-sm font-extrabold text-[#0B0F17] transition-all hover:brightness-105 disabled:opacity-50"
          >
            {busy ? "Memeriksa..." : "Verifikasi Sekarang"}
          </button>
        </form>
      )}
    </div>
  );
}

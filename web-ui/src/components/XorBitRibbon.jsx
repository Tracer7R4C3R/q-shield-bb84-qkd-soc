import { useState } from "react";
import { Binary, AlertTriangle, CheckCircle2 } from "lucide-react";

function normalizeKeyBits(key) {
  if (Array.isArray(key)) return key.map((b) => (Number(b) ? "1" : "0")).join("");
  return String(key ?? "").replace(/[^01]/g, "");
}

function hexToBinary(hex) {
  return String(hex ?? "")
    .replace(/[^0-9a-fA-F]/g, "")
    .split("")
    .map((ch) => parseInt(ch, 16).toString(2).padStart(4, "0"))
    .join("");
}

export default function XorBitRibbon({
  message = "",
  aliceKey,
  bobKey,
  cipherHex = "",
}) {
  const [showAll, setShowAll] = useState(false);

  const aliceBits = normalizeKeyBits(aliceKey);
  const bobBits = normalizeKeyBits(bobKey);
  const cipherBitsFromHex = hexToBinary(cipherHex);

  const chars = Array.from(message).map((ch, idx) => {
    const start = idx * 8;
    const plainByte = ch.charCodeAt(0).toString(2).padStart(8, "0");
    const aliceByte = aliceBits.slice(start, start + 8).padEnd(8, "0");
    const bobByte = bobBits.slice(start, start + 8).padEnd(8, "0");
    const cipherByte =
      cipherBitsFromHex.slice(start, start + 8) ||
      plainByte
        .split("")
        .map((b, i) => (b === aliceByte[i] ? "0" : "1"))
        .join("");

    const mismatches = aliceByte
      .split("")
      .map((b, i) => b !== bobByte[i]);

    return {
      index: idx,
      char: ch === " " ? "␣" : ch,
      plainByte,
      aliceByte,
      bobByte,
      cipherByte,
      mismatches,
      hasKeyFlip: mismatches.some(Boolean),
    };
  });

  if (chars.length === 0) return null;

  const totalKeyFlips = chars.reduce(
    (sum, item) => sum + item.mismatches.filter(Boolean).length,
    0
  );
  const visibleChars = showAll ? chars : chars.slice(0, 4);

  return (
    <div className="mt-4 rounded-xl border border-slate-800 bg-[#050a16] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Binary className="h-4 w-4 text-cyan-400" />
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-200">
            Visual Bit-by-Bit XOR Ribbon (Plaintext ⊕ BB84 Key = Ciphertext)
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {totalKeyFlips > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/45 bg-rose-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-rose-300">
              <AlertTriangle className="h-3 w-3" />
              {totalKeyFlips} noisy key flip{totalKeyFlips > 1 ? "s" : ""}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />0 key bit errors
            </span>
          )}

          {chars.length > 4 && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="cursor-pointer rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-cyan-300 transition hover:border-cyan-400"
            >
              {showAll ? "Show First 4 Chars" : `Show All ${chars.length} Chars`}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {visibleChars.map((item) => (
          <div
            key={item.index}
            className={`rounded-xl border p-3 font-mono text-xs ${
              item.hasKeyFlip
                ? "border-rose-500/50 bg-rose-950/20"
                : "border-slate-800 bg-slate-950/85"
            }`}
          >
            <div className="mb-2 flex items-center justify-between border-b border-slate-800/80 pb-1.5">
              <span className="text-[11px] text-slate-400">
                Byte #{item.index + 1}
              </span>
              <span className="rounded bg-cyan-500/15 px-2 py-0.5 text-xs font-bold text-cyan-300">
                &apos;{item.char}&apos;
              </span>
            </div>

            <div className="space-y-1.5 text-[11px]">
              {/* Row 1: Plaintext */}
              <div className="flex items-center justify-between gap-2">
                <span className="w-16 text-slate-400">PLAIN</span>
                <div className="flex gap-1">
                  {item.plainByte.split("").map((b, i) => (
                    <span
                      key={i}
                      className="flex h-5 w-5 items-center justify-center rounded bg-slate-900 text-slate-200"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              </div>

              {/* Row 2: BB84 Key */}
              <div className="flex items-center justify-between gap-2">
                <span className="w-16 text-violet-300">⊕ KEY</span>
                <div className="flex gap-1">
                  {item.aliceByte.split("").map((b, i) => (
                    <span
                      key={i}
                      title={
                        item.mismatches[i]
                          ? `Alice key=${b}, Bob key=${item.bobByte[i]} (QPU noise flip)`
                          : "Alice & Bob key bit match"
                      }
                      className={`flex h-5 w-5 items-center justify-center rounded font-bold ${
                        item.mismatches[i]
                          ? "border border-rose-400 bg-rose-500/30 text-rose-100"
                          : "bg-violet-500/20 text-violet-200"
                      }`}
                    >
                      {b}
                    </span>
                  ))}
                </div>
              </div>

              {/* Row 3: Ciphertext */}
              <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-1.5">
                <span className="w-16 font-bold text-emerald-300">= CIPHER</span>
                <div className="flex gap-1">
                  {item.cipherByte.split("").map((b, i) => (
                    <span
                      key={i}
                      className="flex h-5 w-5 items-center justify-center rounded bg-emerald-500/20 font-bold text-emerald-200"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
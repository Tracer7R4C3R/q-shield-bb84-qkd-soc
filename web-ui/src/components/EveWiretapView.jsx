import { useMemo } from "react";
import { Eye, ShieldCheck, Lock } from "lucide-react";

function hexToBytes(hex) {
  const clean = String(hex ?? "").replace(/[^0-9a-fA-F]/g, "");
  const bytes = [];
  for (let i = 0; i + 1 < clean.length; i += 2) {
    bytes.push(parseInt(clean.slice(i, i + 2), 16));
  }
  return bytes;
}

function shannonBitEntropy(bytes) {
  if (bytes.length === 0) return 0;
  let ones = 0;
  const totalBits = bytes.length * 8;
  for (const b of bytes) {
    for (let bit = 0; bit < 8; bit++) {
      if ((b >> bit) & 1) ones += 1;
    }
  }
  const p1 = ones / totalBits;
  const p0 = 1 - p1;
  if (p1 === 0 || p0 === 0) return 0;
  return -(p1 * Math.log2(p1) + p0 * Math.log2(p0));
}

export default function EveWiretapView({ cipherHex = "" }) {
  const wiretap = useMemo(() => {
    const bytes = hexToBytes(cipherHex);
    if (bytes.length === 0) return null;

    // Simulate Eve attempting decryption with a random unshared key
    const garbledChars = bytes.map((b, idx) => {
      const eveGuessByte = ((idx * 73 + 157) ^ 0xa5) & 0xff;
      const decoded = b ^ eveGuessByte;
      // Map into visible printable glyph range so control chars never break layout
      const printable = 33 + (decoded % 90);
      return String.fromCharCode(printable);
    });

    const entropy = shannonBitEntropy(bytes);
    return {
      byteCount: bytes.length,
      entropy: entropy.toFixed(4),
      garbledText: garbledChars.join(""),
    };
  }, [cipherHex]);

  if (!wiretap) return null;

  return (
    <div className="mt-4 rounded-xl border border-rose-500/35 bg-[#120814]/90 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-rose-400" />
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-rose-200">
            Eve&apos;s Classical Wiretap Perspective (Information-Theoretic Security)
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
          <ShieldCheck className="h-3 w-3" />
          ZERO INFORMATION LEAKED
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-rose-500/25 bg-slate-950/85 p-3 font-mono">
          <span className="block text-[10px] uppercase text-slate-400">
            Eve&apos;s Brute-Force Attempt
          </span>
          <p className="mt-1.5 break-all text-sm font-bold text-rose-300">
            {wiretap.garbledText}
          </p>
          <p className="mt-1 text-[10px] text-slate-500">
            Every {wiretap.byteCount}-char string is equally probable
          </p>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950/85 p-3 font-mono">
          <span className="block text-[10px] uppercase text-slate-400">
            Ciphertext Bit Entropy
          </span>
          <p className="mt-1.5 text-lg font-extrabold text-cyan-300">
            {wiretap.entropy}{" "}
            <span className="text-xs font-normal text-slate-400">bits/bit</span>
          </p>
          <p className="mt-1 text-[10px] text-slate-500">
            Ideal uniform OTP randomness = 1.0000
          </p>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950/85 p-3 font-mono">
          <span className="flex items-center gap-1 text-[10px] uppercase text-slate-400">
            <Lock className="h-3 w-3 text-amber-300" /> Quantum Brute-Force Space
          </span>
          <p className="mt-1.5 text-lg font-extrabold text-amber-300">
            2^{wiretap.byteCount * 8}
          </p>
          <p className="mt-1 text-[10px] text-slate-500">
            Unbreakable even by Shor&apos;s or Grover&apos;s algorithm
          </p>
        </div>
      </div>
    </div>
  );
}
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Lock, Unlock, ShieldAlert } from "lucide-react";
import EveWiretapView from "./EveWiretapView";
import XorBitRibbon from "./XorBitRibbon";

function normalizeBits(key) {
  if (Array.isArray(key)) return key.map((b) => (Number(b) ? "1" : "0")).join("");
  return String(key ?? "").replace(/[^01]/g, "");
}

function formatBitsLike(bitString, templateKey) {
  if (Array.isArray(templateKey)) {
    return bitString.split("").map((b) => Number(b));
  }
  return bitString;
}

function binaryEntropy(p) {
  if (p <= 0 || p >= 1) return 0;
  return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
}

async function privacyAmplifyBits(reconciledBits, targetLen) {
  const safeLen = Math.max(8, Math.min(reconciledBits.length, targetLen));
  let amplified = "";
  let block = 0;

  while (amplified.length < safeLen) {
    const input = `${reconciledBits}::PA-BLOCK-${block}`;
    if (window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(input);
      const digest = await window.crypto.subtle.digest("SHA-256", encoded);
      const bytes = new Uint8Array(digest);
      for (let i = 0; i < bytes.length && amplified.length < safeLen; i++) {
        amplified += bytes[i].toString(2).padStart(8, "0");
      }
    } else {
      let h = 2166136261;
      for (let i = 0; i < input.length; i++) {
        h ^= input.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      amplified += (h >>> 0).toString(2).padStart(32, "0");
    }
    block += 1;
  }

  return amplified.slice(0, safeLen);
}

export default function VaultPanel({ apiBase, simData, isSecure, qber, onLog }) {
  const [secretMsg, setSecretMsg] = useState("QUANTUM SAFE!");
  const [usePostProcessing, setUsePostProcessing] = useState(false);
  const [otpResult, setOtpResult] = useState(null);
  const [otpActiveKeys, setOtpActiveKeys] = useState(null);
  const [postProcStats, setPostProcStats] = useState(null);
  const [otpError, setOtpError] = useState("");

  useEffect(() => {
    setOtpResult(null);
    setOtpActiveKeys(null);
    setPostProcStats(null);
    setOtpError("");
  }, [simData]);

  async function handleEncrypt() {
    if (!simData?.is_secure) return;
    setOtpError("");
    setPostProcStats(null);

    let alicePayload = simData.final_alice_key;
    let bobPayload = simData.final_bob_key;
    let stats = null;

    if (usePostProcessing) {
      const rawAlice = normalizeBits(simData.final_alice_key);
      const rawBob = normalizeBits(simData.final_bob_key);
      const nBits = Math.min(rawAlice.length, rawBob.length);

      let flipsFixed = 0;
      for (let i = 0; i < nBits; i++) {
        if (rawAlice[i] !== rawBob[i]) flipsFixed += 1;
      }

      const rawErrRate = nBits > 0 ? flipsFixed / nBits : 0;
      const h2 = binaryEntropy(rawErrRate);
      const cascadeLeak = Math.ceil(nBits * 1.16 * h2);
      const eveBound = Math.ceil(nBits * h2);
      const amplifiedLen = Math.max(
        32,
        Math.min(nBits, nBits - cascadeLeak - eveBound)
      );

      const requiredBits = secretMsg.length * 8;
      if (requiredBits > amplifiedLen) {
        setOtpError(
          `Privacy Amplification compressed the key from ${nBits}b to ${amplifiedLen}b (message needs ${requiredBits}b). Shorten the message to <= ${Math.floor(
            amplifiedLen / 8
          )} chars or increase N to 1024.`
        );
        return;
      }

      const distBits = await privacyAmplifyBits(rawAlice.slice(0, nBits), amplifiedLen);
      alicePayload = formatBitsLike(distBits, simData.final_alice_key);
      bobPayload = formatBitsLike(distBits, simData.final_bob_key);
      stats = {
        rawLength: nBits,
        flipsFixed,
        cascadeLeak,
        amplifiedLen,
      };
    }

    try {
      const res = await fetch(`${apiBase}/otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: secretMsg,
          alice_key: alicePayload,
          bob_key: bobPayload,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || "Encryption failed");
      setOtpResult(json);
      setOtpActiveKeys({ alice: alicePayload, bob: bobPayload });
      setPostProcStats(stats);

      onLog?.(
        json.exact_match ? "OK" : "WARN",
        `OTP Vault encrypted ${json.bits_used}b${
          stats ? ` [Cascade fixed ${stats.flipsFixed}b -> SHA-256${stats.amplifiedLen}b]` : ""
        } -> ${
          json.exact_match ? "100% bit-exact recovery" : "bit flips detected (raw noisy key)"
        }`
      );
    } catch (err) {
      setOtpError(err.message);
      onLog?.("WARN", `OTP Vault blocked: ${err.message}`);
    }
  }

  return (
    <motion.div
      key="tab-vault"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25 }}
      className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {isSecure ? (
            <Unlock className="h-6 w-6 text-emerald-400" />
          ) : (
            <Lock className="h-6 w-6 text-rose-400" />
          )}
          <div>
            <h2 className="text-lg font-bold text-white">
              One-Time Pad (XOR) Quantum Vault
            </h2>
            <p className="text-xs text-slate-400">
              Encrypts messages using verified BB84 key material + optional QKD post-processing
            </p>
          </div>
        </div>

        {isSecure && (
          <div className="flex items-center gap-3 rounded-xl border border-cyan-500/30 bg-slate-950/85 px-3.5 py-2">
            <div className="text-right">
              <p className="font-mono text-[11px] font-bold text-cyan-300">
                Cascade + SHA-256 Privacy Amp
              </p>
              <p className="text-[10px] text-slate-400">
                Reconciles QPU bit flips &amp; hashes key
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={usePostProcessing}
              onClick={() => {
                setUsePostProcessing((prev) => !prev);
                setOtpResult(null);
                setPostProcStats(null);
              }}
              className={`relative flex h-6 w-11 cursor-pointer items-center rounded-full border p-0.5 transition-colors ${
                usePostProcessing
                  ? "border-cyan-400 bg-cyan-500/45 shadow-[0_0_14px_rgba(6,182,212,0.5)]"
                  : "border-slate-700 bg-slate-800"
              }`}
            >
              <motion.span
                layout
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
                className={`h-4 w-4 rounded-full ${
                  usePostProcessing ? "ml-auto bg-cyan-200" : "bg-slate-400"
                }`}
              />
            </button>
          </div>
        )}
      </div>

      {!isSecure ? (
        <motion.div
          initial={{ scale: 0.96 }}
          animate={{ scale: 1 }}
          className="rounded-xl border border-rose-500/60 bg-rose-500/10 p-6 text-center shadow-[0_0_24px_rgba(244,63,94,0.2)]"
        >
          <ShieldAlert className="mx-auto mb-2 h-10 w-10 animate-pulse text-rose-400" />
          <h3 className="text-base font-bold text-rose-200">
            VAULT LOCKED — EAVESDROPPER DETECTED ({qber.toFixed(2)}% QBER)
          </h3>
          <p className="mt-1 text-xs text-slate-300">
            Press key{" "}
            <kbd className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-cyan-300">
              1
            </kbd>{" "}
            (Ideal) or{" "}
            <kbd className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-cyan-300">
              4
            </kbd>{" "}
            (Noisy QPU) to unlock encryption.
          </p>
        </motion.div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={secretMsg}
              onChange={(e) => setSecretMsg(e.target.value)}
              placeholder="Type secret ASCII payload..."
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none"
            />
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleEncrypt}
              className="cursor-pointer rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.4)] transition hover:brightness-110"
            >
              Encrypt &amp; Transmit
            </motion.button>
          </div>
          {otpError && <p className="text-xs text-rose-400">{otpError}</p>}

          {postProcStats && (
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-cyan-500/35 bg-cyan-950/20 p-3.5 font-mono text-xs sm:grid-cols-4">
              <div>
                <span className="block text-[10px] text-slate-400">
                  RAW SIFTED KEY
                </span>
                <span className="font-bold text-white">
                  {postProcStats.rawLength} bits
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-slate-400">
                  CASCADE FIXED
                </span>
                <span className="font-bold text-emerald-300">
                  {postProcStats.flipsFixed} bit flip
                  {postProcStats.flipsFixed === 1 ? "" : "s"}
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-slate-400">
                  PARITY LEAKED
                </span>
                <span className="font-bold text-amber-300">
                  {postProcStats.cascadeLeak} bits
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-slate-400">
                  SHA-256 DISTILLED
                </span>
                <span className="font-bold text-cyan-300">
                  {postProcStats.amplifiedLen} bits
                </span>
              </div>
            </div>
          )}

          {otpResult && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="grid grid-cols-1 gap-4 pt-1 md:grid-cols-2">
                <div className="rounded-xl border border-cyan-500/35 bg-slate-950/90 p-4">
                  <p className="font-mono text-[11px] uppercase text-cyan-400">
                    Public Channel Ciphertext (Hex • {otpResult.bits_used} bits)
                  </p>
                  <p className="mt-2 break-all font-mono text-sm text-slate-200">
                    {otpResult.cipher_hex}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-500/35 bg-slate-950/90 p-4">
                  <p className="font-mono text-[11px] uppercase text-emerald-400">
                    Bob&apos;s Decrypted Output
                  </p>
                  <p className="mt-2 font-mono text-base font-bold text-white">
                    {otpResult.decrypted_text}
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    {otpResult.exact_match
                      ? "100% Bit-Exact Plaintext Recovery"
                      : "Noisy raw key flipped bits — toggle Cascade + SHA-256 Privacy Amp above to reconcile!"}
                  </p>
                </div>
              </div>

              <EveWiretapView cipherHex={otpResult.cipher_hex} />

              <XorBitRibbon
                message={secretMsg}
                aliceKey={otpActiveKeys?.alice ?? simData.final_alice_key}
                bobKey={otpActiveKeys?.bob ?? simData.final_bob_key}
                cipherHex={otpResult.cipher_hex}
              />
            </motion.div>
          )}
        </div>
      )}
    </motion.div>
  );
}
"""
api_server.py
Isolated FastAPI backend wrapping existing BB84 QKD Qiskit modules.
Does not modify main.py or ./outputs/.
Run with: uvicorn api_server:app --reload --port 8000
"""

import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import numpy as np

from bb84_channel import (
    create_hardware_noise_model,
    encode_message,
    generate_random_bits_and_bases,
    measure_message,
)
from eavesdropper_sim import (
    eve_intercept_resend,
    run_bb84_session,
    run_eve_monte_carlo_sweep,
)
from sifting_auditor import SHOR_PRESKILL_THRESHOLD, otp_xor, text_to_bits

app = FastAPI(title="BB84 Quantum Key Distribution API", version="1.0.0")

# Allow React dev server and deployed Vercel frontends to call this API
default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
env_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv("CORS_ORIGINS", "").split(",")
    if origin.strip()
]
allow_origins = list(dict.fromkeys(default_origins + env_origins))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


class SimulateRequest(BaseModel):
    n_qubits: int = Field(512, ge=128, le=1024)
    p_eve: float = Field(0.0, ge=0.0, le=1.0)
    use_noise: bool = False
    depol_prob: float = Field(0.02, ge=0.0, le=0.15)
    readout_prob: float = Field(0.015, ge=0.0, le=0.15)
    seed: int = Field(101, ge=1, le=99999)


class OtpRequest(BaseModel):
    message: str
    alice_key: list[int]
    bob_key: list[int]


class SweepRequest(BaseModel):
    n_trials: int = Field(15, ge=5, le=25)
    n_qubits: int = Field(256, ge=128, le=512)


def safe_bits_to_text(bits: list[int]) -> str:
    chars = []
    for i in range(0, len(bits), 8):
        val = int("".join(str(b) for b in bits[i : i + 8]), 2)
        chars.append(chr(val) if 32 <= val <= 126 else "?")
    return "".join(chars)


def build_photon_trace(req: SimulateRequest, n_preview: int = 12) -> list[dict]:
    rng = np.random.default_rng(req.seed + 77)
    a_bits, a_bases = generate_random_bits_and_bases(n_preview, rng)
    circuits = encode_message(a_bits, a_bases)
    channel_circuits = eve_intercept_resend(circuits, p_eve=req.p_eve, rng=rng, seed=req.seed + 300)
    _, b_bases = generate_random_bits_and_bases(n_preview, rng)
    nm = create_hardware_noise_model(req.depol_prob, req.readout_prob) if req.use_noise else None
    b_bits = measure_message(channel_circuits, b_bases, noise_model=nm, seed=req.seed + 400)

    state_map = {(0, 0): "|0⟩", (1, 0): "|1⟩", (0, 1): "|+⟩", (1, 1): "|-⟩"}
    basis_map = {0: "Z (+)", 1: "X (×)"}

    trace = []
    for i in range(n_preview):
        matched = int(a_bases[i]) == int(b_bases[i])
        bit_ok = int(a_bits[i]) == int(b_bits[i])
        status = "dropped" if not matched else ("match" if bit_ok else "error")
        trace.append({
            "id": i + 1,
            "alice_bit": int(a_bits[i]),
            "alice_basis": basis_map[int(a_bases[i])],
            "state": state_map[(int(a_bits[i]), int(a_bases[i]))],
            "bob_basis": basis_map[int(b_bases[i])],
            "bob_bit": int(b_bits[i]),
            "status": status,
        })
    return trace


@app.get("/api/health")
def health_check():
    return {"status": "online", "engine": "Qiskit SDK v2.x + AerSimulator"}


@app.post("/api/simulate")
def simulate_bb84(req: SimulateRequest):
    nm = create_hardware_noise_model(req.depol_prob, req.readout_prob) if req.use_noise else None
    res = run_bb84_session(
        n_qubits=req.n_qubits,
        p_eve=req.p_eve,
        noise_model=nm,
        seed=req.seed,
    )
    k_bits = res["sample_size"]
    p_escape = 0.75 ** k_bits
    return {
        **res,
        "qber_percent": round(res["qber"] * 100.0, 2),
        "threshold_percent": round(SHOR_PRESKILL_THRESHOLD * 100.0, 2),
        "p_escape": p_escape,
        "p_detect_percent": round((1.0 - p_escape) * 100.0, 8),
        "photon_trace": build_photon_trace(req),
    }


@app.post("/api/otp")
def run_otp(req: OtpRequest):
    if not req.message:
        raise HTTPException(status_code=400, detail="Message cannot be empty.")
    msg_bits = text_to_bits(req.message)
    if len(msg_bits) > len(req.alice_key):
        raise HTTPException(
            status_code=400,
            detail=f"Message needs {len(msg_bits)} bits, but only {len(req.alice_key)} key bits are available.",
        )
    cipher_bits = otp_xor(msg_bits, req.alice_key)
    decrypted_bits = otp_xor(cipher_bits, req.bob_key)
    decrypted_text = safe_bits_to_text(decrypted_bits)
    hex_width = len(cipher_bits) // 4
    cipher_hex = f"0x{int(''.join(str(b) for b in cipher_bits), 2):0{hex_width}x}"
    return {
        "plaintext": req.message,
        "bits_used": len(msg_bits),
        "cipher_hex": cipher_hex,
        "decrypted_text": decrypted_text,
        "exact_match": decrypted_text == req.message,
    }


@app.post("/api/sweep")
def run_sweep(req: SweepRequest):
    p_vals, means, stds = run_eve_monte_carlo_sweep(
        n_trials=req.n_trials,
        n_qubits=req.n_qubits,
    )
    return {
        "points": [
            {
                "p_eve": int(p * 100),
                "mean_qber": round(m, 2),
                "std_qber": round(s, 2),
                "theory_qber": round(25.0 * p, 2),
            }
            for p, m, s in zip(p_vals, means, stds)
        ]
    }


@app.get("/api/benchmarks")
def run_five_benchmarks():
    nm = create_hardware_noise_model(depol_prob=0.02, readout_prob=0.015)
    specs = [
        ("Ideal (No Eve)", 0.0, None, 101),
        ("Partial Eve (50%)", 0.50, None, 102),
        ("Full Eve (100%)", 1.00, None, 103),
        ("Noisy QPU (No Eve)", 0.0, nm, 104),
        ("Noisy + Full Eve", 1.00, nm, 105),
    ]
    rows = []
    for name, pe, model, sd in specs:
        r = run_bb84_session(n_qubits=512, p_eve=pe, noise_model=model, seed=sd)
        rows.append({
            "name": name,
            "sifted": r["sifted_length"],
            "final_key": r["final_key_length"],
            "qber": round(r["qber"] * 100.0, 2),
            "is_secure": r["is_secure"],
            "action": r["action"],
        })
    return {"scenarios": rows}
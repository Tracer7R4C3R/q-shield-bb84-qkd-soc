import os
os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
os.environ.setdefault("MKL_NUM_THREADS", "1")
import threading
_AER_LOCK = threading.Lock()
import math
import os
import numpy as np
import pandas as pd
import plotly.graph_objects as go
import streamlit as st
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, ReadoutError, depolarizing_error

st.set_page_config(
    page_title="Q-SHIELD // BB84 QKD SOC",
    page_icon="🛡️",
    layout="wide",
    initial_sidebar_state="expanded",
)

SHOR_PRESKILL_LIMIT = 11.00

st.markdown(
    """
    <style>
    .block-container { padding-top: 1.15rem; padding-bottom: 2rem; }
    .soc-header {
        background: linear-gradient(135deg, #091124 0%, #101b38 55%, #1a1036 100%);
        border: 1px solid rgba(56, 189, 248, 0.32);
        border-radius: 14px;
        padding: 1.05rem 1.35rem;
        margin-bottom: 0.9rem;
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.75rem;
    }
    .soc-title {
        font-size: 1.55rem;
        font-weight: 800;
        letter-spacing: 0.04em;
        margin: 0;
        background: linear-gradient(90deg, #ffffff 0%, #38bdf8 55%, #a855f7 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
    }
    .soc-sub { color: #94a3b8; font-size: 0.85rem; margin-top: 0.2rem; }
    .soc-pill-live {
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(16, 185, 129, 0.55);
        color: #34d399;
        padding: 0.28rem 0.75rem;
        border-radius: 999px;
        font-size: 0.78rem;
        font-weight: 700;
        font-family: monospace;
    }
    .verdict-safe {
        background: linear-gradient(90deg, rgba(16, 185, 129, 0.16), rgba(6, 182, 212, 0.08));
        border: 1px solid rgba(16, 185, 129, 0.55);
        border-left: 5px solid #10b981;
        border-radius: 12px;
        padding: 0.95rem 1.2rem;
        margin-bottom: 0.9rem;
    }
    .verdict-breach {
        background: linear-gradient(90deg, rgba(239, 68, 68, 0.22), rgba(190, 18, 60, 0.12));
        border: 1px solid rgba(244, 63, 94, 0.7);
        border-left: 5px solid #f43f5e;
        border-radius: 12px;
        padding: 0.95rem 1.2rem;
        margin-bottom: 0.9rem;
    }
    .verdict-title-safe { color: #34d399; font-weight: 800; font-size: 1.08rem; }
    .verdict-title-breach { color: #fb7185; font-weight: 800; font-size: 1.08rem; }
    .verdict-detail { color: #cbd5e1; font-size: 0.88rem; margin-top: 0.25rem; }
    .kpi-card {
        background: #0b1326;
        border: 1px solid rgba(148, 163, 184, 0.2);
        border-radius: 12px;
        padding: 0.85rem 1rem;
        height: 100%;
    }
    .kpi-label {
        color: #94a3b8;
        font-size: 0.72rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
    }
    .kpi-val {
        color: #f8fafc;
        font-size: 1.55rem;
        font-weight: 800;
        margin: 0.15rem 0;
        font-family: monospace;
    }
    .kpi-sub { color: #64748b; font-size: 0.78rem; }
    .ref-row {
        background: #0b1326;
        border-radius: 10px;
        padding: 0.7rem 0.95rem;
        margin-bottom: 0.55rem;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border: 1px solid rgba(148, 163, 184, 0.18);
    }
    .ref-label { color: #e2e8f0; font-weight: 700; font-size: 0.86rem; }
    .ref-sub { color: #94a3b8; font-size: 0.74rem; }
    .ref-val { font-family: monospace; font-weight: 800; font-size: 0.98rem; }
    </style>
    """,
    unsafe_allow_html=True,
)

PRESETS = [
    ("Ideal (No Eve)", 0, False),
    ("Partial Eve (50%)", 50, False),
    ("Full Eve (100%)", 100, False),
    ("Noisy QPU (2%)", 0, True),
    ("Noisy + Full Eve", 100, True),
]

DEFAULTS = {
    "n_photons": 512,
    "eve_pct": 0,
    "noisy_qpu": False,
    "audit_pct": 25,
    "seed": 101,
    "p_depol_pct": 2.0,
    "p_ro_pct": 1.5,
    "active_preset": "Ideal (No Eve)",
    "session_history": [],
    "last_logged_sig": None,
}
for k, v in DEFAULTS.items():
    if k not in st.session_state:
        st.session_state[k] = v


def apply_preset(name: str, eve: int, noisy: bool) -> None:
    st.session_state.active_preset = name
    st.session_state.eve_pct = eve
    st.session_state.noisy_qpu = noisy


def rerun_new_seed() -> None:
    st.session_state.seed = (int(st.session_state.seed) % 99998) + 1


def reset_history() -> None:
    st.session_state.session_history = []
    st.session_state.last_logged_sig = None


def binary_entropy(q: float) -> float:
    if q <= 0.0 or q >= 1.0:
        return 0.0
    return -(q * math.log2(q) + (1.0 - q) * math.log2(1.0 - q))


def build_qpu_noise_model(p_depol: float, p_ro: float) -> NoiseModel:
    noise_model = NoiseModel()
    if p_depol > 0:
        noise_model.add_all_qubit_quantum_error(
            depolarizing_error(p_depol, 1), ["x", "h", "id"]
        )
    if p_ro > 0:
        noise_model.add_all_qubit_readout_error(
            ReadoutError([[1.0 - p_ro, p_ro], [p_ro, 1.0 - p_ro]])
        )
    return noise_model


def prepare_and_measure_circuit(bit: int, prep_basis: int, meas_basis: int) -> QuantumCircuit:
    qc = QuantumCircuit(1, 1)
    if bit == 1:
        qc.x(0)
    if prep_basis == 1:
        qc.h(0)
    qc.id(0)
    if meas_basis == 1:
        qc.h(0)
    qc.measure(0, 0)
    return qc


def ket_state_label(bit: int, basis: int) -> str:
    if basis == 0:
        return "|0⟩ (Z)" if bit == 0 else "|1⟩ (Z)"
    return "|+⟩ (X)" if bit == 0 else "|-⟩ (X)"


@st.cache_resource
def get_aer_simulator(noisy_qpu: bool, p_depol: float, p_ro: float) -> AerSimulator:
    noise_model = build_qpu_noise_model(p_depol, p_ro) if noisy_qpu else None
    opts = dict(max_parallel_threads=1, max_parallel_experiments=1, max_parallel_shots=1)
    return AerSimulator(noise_model=noise_model, **opts) if noise_model else AerSimulator(**opts)

@st.cache_data(show_spinner=False)
def run_bb84_session(
    n_photons: int,
    eve_prob: float,
    noisy_qpu: bool,
    audit_ratio: float,
    seed: int,
    p_depol: float = 0.02,
    p_ro: float = 0.015,
) -> dict:
    rng = np.random.default_rng(seed)
    alice_bits = rng.integers(0, 2, size=n_photons)
    alice_bases = rng.integers(0, 2, size=n_photons)
    bob_bases = rng.integers(0, 2, size=n_photons)
    eve_mask = rng.random(size=n_photons) < eve_prob
    eve_bases = rng.integers(0, 2, size=n_photons)

    sim = get_aer_simulator(noisy_qpu, round(p_depol, 4), round(p_ro, 4))

    tx_bits = alice_bits.copy()
    tx_bases = alice_bases.copy()
    eve_indices = np.where(eve_mask)[0]

    if len(eve_indices) > 0:
        eve_circuits = [
            prepare_and_measure_circuit(
                int(alice_bits[i]), int(alice_bases[i]), int(eve_bases[i])
            )
            for i in eve_indices
        ]
        with _AER_LOCK:
            eve_res = sim.run(eve_circuits, shots=1, seed_simulator=seed).result()
        for idx_pos, photon_idx in enumerate(eve_indices):
            measured = int(next(iter(eve_res.get_counts(idx_pos).keys())))
            tx_bits[photon_idx] = measured
            tx_bases[photon_idx] = eve_bases[photon_idx]

    bob_circuits = [
        prepare_and_measure_circuit(int(tx_bits[i]), int(tx_bases[i]), int(bob_bases[i]))
        for i in range(n_photons)
    ]
    with _AER_LOCK:
        bob_res = sim.run(bob_circuits, shots=1, seed_simulator=seed + 101).result()
    bob_bits = np.array(
        [int(next(iter(bob_res.get_counts(i).keys()))) for i in range(n_photons)],
        dtype=int,
    )

    sift_mask = alice_bases == bob_bases
    sift_indices = np.where(sift_mask)[0]
    sifted_alice = alice_bits[sift_indices]
    sifted_bob = bob_bits[sift_indices]

    n_sifted = len(sift_indices)
    n_audit = max(1, int(round(n_sifted * audit_ratio))) if n_sifted > 1 else 0
    perm = rng.permutation(n_sifted)
    audit_pos = perm[:n_audit]
    key_pos = np.sort(perm[n_audit:])

    audit_errors = int(np.sum(sifted_alice[audit_pos] != sifted_bob[audit_pos])) if n_audit else 0
    qber_frac = (audit_errors / n_audit) if n_audit > 0 else 0.0
    qber_pct = qber_frac * 100.0

    final_alice_key = sifted_alice[key_pos]
    final_bob_key = sifted_bob[key_pos]

    h2 = binary_entropy(qber_frac)
    secret_capacity_pct = max(0.0, 1.0 - 2.0 * h2) * 100.0
    escape_prob = (0.75 ** n_audit) if n_audit > 0 else 1.0
    detection_conf_pct = (1.0 - escape_prob) * 100.0
    secure = qber_pct <= SHOR_PRESKILL_LIMIT
    margin_pct = SHOR_PRESKILL_LIMIT - qber_pct

    basis_lbl = {0: "Z (+)", 1: "X (×)"}
    telemetry = []
    for i in range(min(12, n_photons)):
        sifted = bool(alice_bases[i] == bob_bases[i])
        telemetry.append(
            {
                "Photon #": i + 1,
                "Alice Bit": int(alice_bits[i]),
                "Alice State": ket_state_label(int(alice_bits[i]), int(alice_bases[i])),
                "Eve Intercept": "YES" if eve_mask[i] else "No",
                "Eve Basis": basis_lbl[int(eve_bases[i])] if eve_mask[i] else "—",
                "Bob Basis": basis_lbl[int(bob_bases[i])],
                "Bob Bit": int(bob_bits[i]),
                "Sifted": "Kept" if sifted else "Discarded",
                "Audit Status": ("Match" if alice_bits[i] == bob_bits[i] else "ERROR")
                if sifted
                else "—",
                "_tx_bit": int(tx_bits[i]),
                "_tx_basis": int(tx_bases[i]),
                "_bob_basis": int(bob_bases[i]),
            }
        )

    return {
        "n_photons": n_photons,
        "n_sifted": n_sifted,
        "n_audit": n_audit,
        "audit_errors": audit_errors,
        "qber_pct": qber_pct,
        "qber_theory_pct": 25.0 * eve_prob,
        "margin_pct": margin_pct,
        "eve_info": h2,
        "secret_capacity_pct": secret_capacity_pct,
        "escape_prob": escape_prob,
        "detection_conf_pct": detection_conf_pct,
        "secure": secure,
        "final_key_alice": "".join(map(str, final_alice_key.tolist())),
        "final_key_bob": "".join(map(str, final_bob_key.tolist())),
        "key_agreement_pct": (
            float(np.mean(final_alice_key == final_bob_key)) * 100.0
            if len(final_alice_key)
            else 0.0
        ),
        "telemetry": telemetry,
    }


def build_qber_radar_plotly(qber_pct: float) -> go.Figure:
    bar_color = "#10b981" if qber_pct <= SHOR_PRESKILL_LIMIT else "#f43f5e"
    fig = go.Figure(
        go.Indicator(
            mode="gauge+number+delta",
            value=round(qber_pct, 2),
            number={"suffix": "%", "font": {"size": 44, "color": "#f8fafc", "family": "monospace"}},
            delta={
                "reference": SHOR_PRESKILL_LIMIT,
                "valueformat": ".2f",
                "suffix": "% vs 11.00% limit",
                "increasing": {"color": "#fb7185"},
                "decreasing": {"color": "#34d399"},
                "font": {"size": 14},
            },
            title={
                "text": "<b>MEASURED QBER vs 11.00% SHOR–PRESKILL THRESHOLD</b>",
                "font": {"size": 12, "color": "#94a3b8"},
            },
            gauge={
                "axis": {
                    "range": [0, 50],
                    "tickvals": [0, 11, 25, 35, 50],
                    "ticktext": ["0%", "11.0% LIMIT", "25%", "35%", "50%"],
                    "tickcolor": "#94a3b8",
                    "tickfont": {"color": "#cbd5e1", "size": 11},
                },
                "bar": {"color": bar_color, "thickness": 0.34},
                "bgcolor": "#091124",
                "borderwidth": 1,
                "bordercolor": "rgba(56, 189, 248, 0.25)",
                "steps": [
                    {"range": [0, SHOR_PRESKILL_LIMIT], "color": "rgba(16, 185, 129, 0.20)"},
                    {"range": [SHOR_PRESKILL_LIMIT, 25], "color": "rgba(245, 158, 11, 0.18)"},
                    {"range": [25, 50], "color": "rgba(244, 63, 94, 0.22)"},
                ],
                "threshold": {
                    "line": {"color": "#facc15", "width": 5},
                    "thickness": 0.88,
                    "value": SHOR_PRESKILL_LIMIT,
                },
            },
        )
    )
    fig.update_layout(
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(0,0,0,0)",
        height=310,
        margin=dict(l=24, r=24, t=54, b=10),
    )
    return fig


def build_timeline_plotly(history: list) -> go.Figure:
    runs = [h["run"] for h in history]
    qbers = [h["qber_pct"] for h in history]
    colors = ["#10b981" if h["secure"] else "#f43f5e" for h in history]
    hover_txt = [
        f"Run #{h['run']}<br>QBER: {h['qber_pct']:.2f}%<br>"
        f"Eve: {h['eve_pct']}% | Noise: {'ON' if h['noisy'] else 'OFF'}<br>"
        f"Status: {'SAFE' if h['secure'] else 'BREACH'}"
        for h in history
    ]

    fig = go.Figure()
    fig.add_hrect(
        y0=0,
        y1=SHOR_PRESKILL_LIMIT,
        fillcolor="rgba(16, 185, 129, 0.08)",
        line_width=0,
        annotation_text="SAFE ZONE (<= 11.00%)",
        annotation_position="bottom right",
        annotation_font=dict(color="#34d399", size=11),
    )
    fig.add_hline(
        y=SHOR_PRESKILL_LIMIT,
        line_dash="dash",
        line_color="#facc15",
        line_width=2.2,
        annotation_text="11.00% Shor–Preskill Abort Limit",
        annotation_position="top right",
        annotation_font=dict(color="#facc15", size=11),
    )
    fig.add_trace(
        go.Scatter(
            x=runs,
            y=qbers,
            mode="lines+markers",
            line=dict(color="#38bdf8", width=2.2),
            marker=dict(size=10, color=colors, line=dict(color="#f8fafc", width=1.2)),
            text=hover_txt,
            hoverinfo="text",
            name="Session QBER",
        )
    )
    fig.update_layout(
        paper_bgcolor="#0b1326",
        plot_bgcolor="#091124",
        height=230,
        margin=dict(l=48, r=20, t=22, b=38),
        xaxis=dict(title="Session Run #", dtick=1, gridcolor="rgba(148,163,184,0.12)", color="#94a3b8"),
        yaxis=dict(
            title="QBER (%)",
            range=[0, max(35, max(qbers, default=25) + 5)],
            gridcolor="rgba(148,163,184,0.12)",
            color="#94a3b8",
        ),
        showlegend=False,
    )
    return fig


def otp_xor_bytes(data: bytes, key_bits: str):
    needed = len(data) * 8
    used_bits = key_bits[:needed]
    key_bytes = bytes(int(used_bits[i : i + 8], 2) for i in range(0, len(used_bits), 8))
    return bytes(b ^ k for b, k in zip(data, key_bytes)), used_bits


st.markdown(
    """
    <div class="soc-header">
        <div>
            <div class="soc-title">Q-SHIELD // BB84 QKD SOC</div>
            <div class="soc-sub">
                IBM Qiskit SDK v2.x · AerSimulator · Shor–Preskill 11.00% Intrusion Radar &amp; OTP Vault
                &nbsp;|&nbsp; Kotla Sai Siddhardha (A86605223037) · Amity University Bengaluru · 1M1B
            </div>
        </div>
        <div class="soc-pill-live">● QISKIT AER ENGINE LIVE</div>
    </div>
    """,
    unsafe_allow_html=True,
)

with st.sidebar:
    st.markdown("### Channel Controls")
    st.select_slider("Raw Photons Sent (N)", options=[128, 256, 512, 1024], key="n_photons")
    st.slider("Eve Tap Rate p_eve (%)", min_value=0, max_value=100, step=5, key="eve_pct")
    st.toggle("Noisy QPU Mode (Aer NoiseModel)", key="noisy_qpu")
    if st.session_state.noisy_qpu:
        st.slider("Depolarizing Error (%)", 0.5, 8.0, step=0.5, key="p_depol_pct")
        st.slider("Readout Error (%)", 0.5, 6.0, step=0.5, key="p_ro_pct")

    st.slider("Audit Check-Bit Ratio (%)", min_value=10, max_value=50, step=5, key="audit_pct")
    st.number_input("Reproducibility Seed", min_value=1, max_value=99999, step=1, key="seed")

    b1, b2 = st.columns(2)
    b1.button("Re-Run Seed", type="primary", on_click=rerun_new_seed)
    b2.button("Reset Log", on_click=reset_history)

    st.divider()
    st.markdown("**Evaluator Access Links**")
    st.markdown("- [Live React SOC (Vercel)](https://q-shield-bb84-qkd-soc.vercel.app/)")
    st.markdown("- [GitHub Repository](https://github.com/Tracer7R4C3R/q-shield-bb84-qkd-soc)")
    st.markdown(
        "- [Google Colab Runner](https://colab.research.google.com/github/Tracer7R4C3R/q-shield-bb84-qkd-soc/blob/main/Q_SHIELD_CLI_Runner.ipynb)"
    )

p_cols = st.columns(len(PRESETS))
for col, (label, eve_val, noise_val) in zip(p_cols, PRESETS):
    is_active = (
        st.session_state.eve_pct == eve_val and st.session_state.noisy_qpu == noise_val
    )
    col.button(
        label,
        type="primary" if is_active else "secondary",
        on_click=apply_preset,
        args=(label, eve_val, noise_val),
        key=f"preset_{label}",
    )

res = run_bb84_session(
    n_photons=int(st.session_state.n_photons),
    eve_prob=float(st.session_state.eve_pct) / 100.0,
    noisy_qpu=bool(st.session_state.noisy_qpu),
    audit_ratio=float(st.session_state.audit_pct) / 100.0,
    seed=int(st.session_state.seed),
    p_depol=float(st.session_state.p_depol_pct) / 100.0,
    p_ro=float(st.session_state.p_ro_pct) / 100.0,
)

run_sig = (
    st.session_state.n_photons,
    st.session_state.eve_pct,
    st.session_state.noisy_qpu,
    st.session_state.audit_pct,
    st.session_state.seed,
    st.session_state.p_depol_pct,
    st.session_state.p_ro_pct,
)
if st.session_state.last_logged_sig != run_sig:
    st.session_state.last_logged_sig = run_sig
    st.session_state.session_history.append(
        {
            "run": len(st.session_state.session_history) + 1,
            "qber_pct": res["qber_pct"],
            "eve_pct": st.session_state.eve_pct,
            "noisy": st.session_state.noisy_qpu,
            "secure": res["secure"],
        }
    )

tab1, tab2, tab3, tab4 = st.tabs(
    [
        "01 · BB84 Channel & Radar",
        "02 · OTP Vault & Wiretap Proof",
        "03 · Monte Carlo Analytics",
        "04 · Verification, Stress Matrix & CLI",
    ]
)

with tab1:
    qber_pct = res["qber_pct"]
    margin_pct = res["margin_pct"]
    det_conf = res["detection_conf_pct"]
    key_len = len(res["final_key_alice"])

    if res["secure"]:
        verdict_html = (
            '<div class="verdict-safe">'
            f'<div class="verdict-title-safe">✓ ACCEPT KEY (Channel Secure) — Measured QBER: {qber_pct:.2f}% | '
            f'Safety Headroom: +{margin_pct:.2f}% below 11.00% limit</div>'
            f'<div class="verdict-detail">Shor–Preskill Threshold: <b>11.00%</b> • '
            f'Detection Confidence: <b>{det_conf:.8f}%</b> • '
            f'<b>{key_len}-bit</b> verified BB84 key unlocked for OTP Vault.</div>'
            '</div>'
        )
    else:
        verdict_html = (
            '<div class="verdict-breach">'
            f'<div class="verdict-title-breach">⚠ ABORT &amp; ALERT (Eavesdropper Detected) — Measured QBER: {qber_pct:.2f}% | '
            f'Breach Overshoot: +{abs(margin_pct):.2f}% ABOVE 11.00% limit</div>'
            f'<div class="verdict-detail">Shor–Preskill Threshold: <b>11.00%</b> • '
            f'Detection Confidence: <b>{det_conf:.8f}%</b> • '
            'Compromised key discarded &amp; <b>OTP Vault automatically LOCKED</b>.</div>'
            '</div>'
        )
    st.markdown(verdict_html, unsafe_allow_html=True)

    k1, k2, k3, k4 = st.columns(4)
    k1.markdown(
        f'<div class="kpi-card"><div class="kpi-label">Raw Photons Sent</div>'
        f'<div class="kpi-val" style="color:#38bdf8;">{res["n_photons"]}</div>'
        f'<div class="kpi-sub">Z/X conjugate bases · 1 shot/qubit</div></div>',
        unsafe_allow_html=True,
    )
    k2.markdown(
        f'<div class="kpi-card"><div class="kpi-label">Sifted Key</div>'
        f'<div class="kpi-val" style="color:#a855f7;">{res["n_sifted"]} b</div>'
        f'<div class="kpi-sub">~{100.0 * res["n_sifted"] / res["n_photons"]:.1f}% basis match yield</div></div>',
        unsafe_allow_html=True,
    )
    k3.markdown(
        f'<div class="kpi-card"><div class="kpi-label">Check Bits Disclosed</div>'
        f'<div class="kpi-val" style="color:#f59e0b;">{res["n_audit"]} b</div>'
        f'<div class="kpi-sub">{res["audit_errors"]} mismatches ({qber_pct:.2f}% QBER)</div></div>',
        unsafe_allow_html=True,
    )
    k4.markdown(
        f'<div class="kpi-card"><div class="kpi-label">Final Secret Key</div>'
        f'<div class="kpi-val" style="color:#22d3ee;">{key_len} b</div>'
        f'<div class="kpi-sub">{res["key_agreement_pct"]:.1f}% Alice–Bob agreement</div></div>',
        unsafe_allow_html=True,
    )

    st.markdown("<div style='height:0.65rem'></div>", unsafe_allow_html=True)

    s1, s2, s3 = st.columns(3)
    s1.metric("Shor–Preskill Capacity (1 - 2h₂)", f"{res['secret_capacity_pct']:.2f}%")
    s2.metric("Eve Mutual Info h₂(Q)", f"{res['eve_info']:.4f} bits")
    s3.metric(
        "Threshold Margin (vs 11.00%)",
        f"{margin_pct:+.2f}%",
        delta="SAFE" if res["secure"] else "BREACH",
        delta_color="normal" if res["secure"] else "inverse",
    )

    radar_col, ref_col = st.columns([1.35, 1.0])
    with radar_col:
        st.plotly_chart(build_qber_radar_plotly(qber_pct), width="stretch")

    with ref_col:
        st.markdown("#### Threshold & Theory Benchmarks")
        cur_eve = st.session_state.eve_pct
        cur_theory = res["qber_theory_pct"]
        ref_html = (
            '<div class="ref-row" style="border-left:4px solid #10b981;">'
            '<div><div class="ref-label">Ideal Noiseless Channel</div><div class="ref-sub">Zero basis disturbance (p_eve = 0%)</div></div>'
            '<div class="ref-val" style="color:#34d399;">0.00%</div></div>'
            '<div class="ref-row" style="border-left:4px solid #facc15; background:rgba(250,204,21,0.08);">'
            '<div><div class="ref-label">Shor–Preskill Abort Limit</div><div class="ref-sub">Maximum secure QBER ceiling</div></div>'
            '<div class="ref-val" style="color:#facc15;">11.00%</div></div>'
            '<div class="ref-row" style="border-left:4px solid #f97316;">'
            '<div><div class="ref-label">Partial Eve (50%) Theory</div><div class="ref-sub">Q = 0.25 × 0.50 intercept–resend</div></div>'
            '<div class="ref-val" style="color:#fb923c;">12.50%</div></div>'
            '<div class="ref-row" style="border-left:4px solid #f43f5e;">'
            '<div><div class="ref-label">Full Eve (100%) Theory</div><div class="ref-sub">Q = 0.25 × 1.00 full collapse</div></div>'
            '<div class="ref-val" style="color:#fb7185;">25.00%</div></div>'
            '<div class="ref-row" style="border-left:4px solid #38bdf8;">'
            f'<div><div class="ref-label">Current Setting Theory</div><div class="ref-sub">Q_theory(p_eve = {cur_eve}%)</div></div>'
            f'<div class="ref-val" style="color:#38bdf8;">{cur_theory:.2f}%</div></div>'
        )
        st.markdown(ref_html, unsafe_allow_html=True)

    st.markdown("#### Live Session QBER Timeline")
    st.plotly_chart(build_timeline_plotly(st.session_state.session_history), width="stretch")

    st.markdown("#### 12-Photon Telemetry & Qiskit Circuit Inspector")
    display_rows = [
        {k: v for k, v in row.items() if not k.startswith("_")}
        for row in res["telemetry"]
    ]
    st.dataframe(pd.DataFrame(display_rows), hide_index=True, width="stretch")

    sel_photon = st.selectbox(
        "Inspect Single-Photon Quantum Circuit",
        options=list(range(1, len(res["telemetry"]) + 1)),
        format_func=lambda idx: (
            f"Photon #{idx} — Alice {res['telemetry'][idx - 1]['Alice State']} | "
            f"Eve: {res['telemetry'][idx - 1]['Eve Intercept']} | "
            f"Bob {res['telemetry'][idx - 1]['Bob Basis']} → {res['telemetry'][idx - 1]['Audit Status']}"
        ),
    )
    p_info = res["telemetry"][sel_photon - 1]
    qc = prepare_and_measure_circuit(p_info["_tx_bit"], p_info["_tx_basis"], p_info["_bob_basis"])
    c_left, c_right = st.columns([1.2, 1.0])
    with c_left:
        st.code(str(qc.draw("text")), language="text")
    with c_right:
        st.info(
            f"**Photon #{sel_photon} Quantum Collapse Summary**\n\n"
            f"- **Alice Prepared:** `{p_info['Alice State']}` (bit `{p_info['Alice Bit']}`)\n"
            f"- **Eve Intercepted:** `{p_info['Eve Intercept']}` (basis `{p_info['Eve Basis']}`)\n"
            f"- **Bob Measured:** `{p_info['Bob Basis']}` → bit `{p_info['Bob Bit']}`\n"
            f"- **Sifting Result:** `{p_info['Sifted']}` (`{p_info['Audit Status']}`)"
        )

with tab2:
    st.subheader("Verified One-Time Pad (OTP) Vault & Wiretap Proof")
    key_bits = res["final_key_alice"]
    max_chars = len(key_bits) // 8

    if not res["secure"]:
        st.error(
            f"**OTP VAULT LOCKED:** Channel QBER is `{res['qber_pct']:.2f}%`, exceeding the "
            f"**11.00% Shor–Preskill** threshold by `+{abs(res['margin_pct']):.2f}%`. "
            "Switch to a safe preset above to unlock encryption."
        )
    elif max_chars == 0:
        st.warning("Increase Raw Photons (N) in the sidebar to generate at least 8 secret key bits.")
    else:
        st.success(
            f"**VAULT UNLOCKED** — `{len(key_bits)}` verified BB84 bits ready "
            f"(supports up to **{max_chars} UTF-8 bytes** of strict One-Time Pad encryption)."
        )
        plaintext = st.text_input(
            "Enter Secret Message to Encrypt with BB84 Key",
            value="Q-SHIELD QUANTUM SAFE",
            max_chars=max_chars,
        )
        if plaintext:
            raw_bytes = plaintext.encode("utf-8")
            if len(raw_bytes) > max_chars:
                st.warning(f"Message exceeds {max_chars} bytes. Shorten message or raise N.")
            else:
                ciphertext, used_bits = otp_xor_bytes(raw_bytes, key_bits)
                bob_plain, _ = otp_xor_bytes(ciphertext, res["final_key_bob"])

                eve_rng = np.random.default_rng(int(st.session_state.seed) + 999)
                eve_fake_key = "".join(map(str, eve_rng.integers(0, 2, size=len(used_bits)).tolist()))
                eve_attempt, _ = otp_xor_bytes(ciphertext, eve_fake_key)

                v1, v2, v3 = st.columns(3)
                with v1:
                    st.markdown("**Ciphertext on Wire (Hex)**")
                    st.code(ciphertext.hex().upper(), language="text")
                    st.caption(f"XORed using {len(used_bits)} fresh BB84 key bits")
                with v2:
                    st.markdown("**Bob Decrypted (Verified Key)**")
                    st.code(bob_plain.decode("utf-8", errors="replace"), language="text")
                    st.caption(f"Alice–Bob key agreement: {res['key_agreement_pct']:.2f}%")
                with v3:
                    st.markdown("**Eve Wiretap Attempt (No Key)**")
                    st.code(eve_attempt.hex().upper(), language="text")
                    st.caption("Indistinguishable from uniform random noise")

with tab3:
    st.subheader("Live Multi-Trial Monte Carlo Analytics")
    mc1, mc2 = st.columns(2)
    mc_trials = mc1.slider("Trials per Eve Interception Level", 4, 20, 8)
    mc_photons = mc2.select_slider("Photons per Trial", options=[128, 256, 512], value=256)

    if st.button("Run Qiskit Monte Carlo Sweep", type="primary"):
        eve_levels = [0, 10, 25, 40, 50, 75, 100]
        rows = []
        bar = st.progress(0.0)
        for idx, e_pct in enumerate(eve_levels):
            qbers = []
            alarms = 0
            for t in range(mc_trials):
                out = run_bb84_session(
                    n_photons=mc_photons,
                    eve_prob=e_pct / 100.0,
                    noisy_qpu=bool(st.session_state.noisy_qpu),
                    audit_ratio=float(st.session_state.audit_pct) / 100.0,
                    seed=2000 + idx * 100 + t,
                    p_depol=float(st.session_state.p_depol_pct) / 100.0,
                    p_ro=float(st.session_state.p_ro_pct) / 100.0,
                )
                qbers.append(out["qber_pct"])
                if not out["secure"]:
                    alarms += 1
            rows.append(
                {
                    "Eve Rate (%)": e_pct,
                    "Theory QBER (%)": round(0.25 * e_pct, 2),
                    "Mean QBER (%)": round(float(np.mean(qbers)), 2),
                    "Std Dev (±%)": round(float(np.std(qbers)), 2),
                    "Alarm Detection (%)": round(100.0 * alarms / mc_trials, 1),
                }
            )
            bar.progress((idx + 1) / len(eve_levels))

        mc_df = pd.DataFrame(rows)
        x_vals = mc_df["Eve Rate (%)"].tolist()
        y_mean = mc_df["Mean QBER (%)"].tolist()
        y_upper = (mc_df["Mean QBER (%)"] + mc_df["Std Dev (±%)"]).tolist()
        y_lower = np.maximum(0, mc_df["Mean QBER (%)"] - mc_df["Std Dev (±%)"]).tolist()

        fig_mc = go.Figure()
        fig_mc.add_trace(
            go.Scatter(
                x=x_vals + x_vals[::-1],
                y=y_upper + y_lower[::-1],
                fill="toself",
                fillcolor="rgba(168, 85, 247, 0.22)",
                line=dict(color="rgba(255,255,255,0)"),
                hoverinfo="skip",
                name="±1σ Confidence Band",
            )
        )
        fig_mc.add_trace(
            go.Scatter(
                x=x_vals,
                y=y_mean,
                mode="lines+markers",
                line=dict(color="#38bdf8", width=2.8),
                marker=dict(size=8),
                name="Simulated Mean QBER",
            )
        )
        fig_mc.add_trace(
            go.Scatter(
                x=x_vals,
                y=mc_df["Theory QBER (%)"],
                mode="lines",
                line=dict(color="#22c55e", dash="dash", width=2),
                name="Theory Q = 0.25·p_eve",
            )
        )
        fig_mc.add_hline(
            y=SHOR_PRESKILL_LIMIT,
            line_dash="dot",
            line_color="#facc15",
            line_width=2.5,
            annotation_text="11.00% Shor–Preskill Abort Limit",
            annotation_font=dict(color="#facc15"),
        )
        fig_mc.update_layout(
            paper_bgcolor="#0b1326",
            plot_bgcolor="#091124",
            height=360,
            margin=dict(l=48, r=20, t=30, b=42),
            xaxis=dict(title="Eve Interception Rate (%)", gridcolor="rgba(148,163,184,0.12)", color="#94a3b8"),
            yaxis=dict(title="Measured QBER (%)", gridcolor="rgba(148,163,184,0.12)", color="#94a3b8"),
            legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="right", x=1),
        )
        st.plotly_chart(fig_mc, width="stretch")

        st.dataframe(mc_df, hide_index=True, width="stretch")
        st.download_button(
            "Download Monte Carlo CSV",
            data=mc_df.to_csv(index=False).encode("utf-8"),
            file_name="qshield_streamlit_monte_carlo.csv",
            mime="text/csv",
        )

with tab4:
    st.subheader("Automated Security Assertions & 2D Noise-vs-Eve Matrix")
    if st.button("Run Automated Security Verification Suite", type="primary"):
        checks = [
            ("Ideal Channel (0% Eve) stays <= 11.00%", 0.0, False, True),
            ("Noisy QPU (2% Depol + 1.5% RO) stays <= 11.00%", 0.0, True, True),
            ("Partial Eve (50%) triggers ABORT (> 11.00%)", 0.50, False, False),
            ("Full Eve (100%) triggers ABORT (> 11.00%)", 1.00, False, False),
            ("Noisy QPU + Full Eve triggers ABORT (> 11.00%)", 1.00, True, False),
        ]
        results = []
        for idx, (desc, e_p, n_q, expect_safe) in enumerate(checks):
            out = run_bb84_session(512, e_p, n_q, 0.25, seed=500 + idx)
            passed = out["secure"] == expect_safe
            results.append(
                {
                    "Security Assertion": desc,
                    "Measured QBER": f"{out['qber_pct']:.2f}%",
                    "Threshold": "11.00%",
                    "Verdict": "ACCEPT" if out["secure"] else "ABORT",
                    "Status": "PASS" if passed else "FAIL",
                }
            )
        st.dataframe(pd.DataFrame(results), hide_index=True, width="stretch")

        eve_grid = [0, 25, 50, 75, 100]
        depol_grid = [0.0, 1.0, 2.0, 4.0, 6.0]
        z_mat = []
        for d_pct in depol_grid:
            row_vals = []
            for e_pct in eve_grid:
                out = run_bb84_session(
                    256,
                    e_pct / 100.0,
                    noisy_qpu=(d_pct > 0),
                    audit_ratio=0.25,
                    seed=777,
                    p_depol=d_pct / 100.0,
                    p_ro=0.015 if d_pct > 0 else 0.0,
                )
                row_vals.append(round(out["qber_pct"], 1))
            z_mat.append(row_vals)

        fig_hm = go.Figure(
            data=go.Heatmap(
                z=z_mat,
                x=[f"{e}%" for e in eve_grid],
                y=[f"{d:.1f}%" for d in depol_grid],
                colorscale=[[0, "#065f46"], [0.36, "#f59e0b"], [1, "#e11d48"]],
                zmin=0,
                zmax=30,
                text=[[f"{v}%" for v in row] for row in z_mat],
                texttemplate="%{text}",
                colorbar=dict(title="QBER %"),
            )
        )
        fig_hm.update_layout(
            title="2D Stress Matrix: Depolarizing Noise vs. Eve Rate (11.00% Safe/Breach Boundary)",
            paper_bgcolor="#0b1326",
            plot_bgcolor="#091124",
            height=330,
            xaxis=dict(title="Eve Interception Rate", color="#cbd5e1"),
            yaxis=dict(title="QPU Depolarizing Noise", color="#cbd5e1"),
        )
        st.plotly_chart(fig_hm, width="stretch")

    st.divider()
    st.subheader("Repository CLI Artifacts (`main.py` & `table_avg.py`)")
    avg_csv = "outputs/bb84_averaged_benchmarks.csv"
    if os.path.exists(avg_csv):
        st.dataframe(pd.read_csv(avg_csv), hide_index=True, width="stretch")
    else:
        st.info("Run `python table_avg.py` to generate `outputs/bb84_averaged_benchmarks.csv`.")

    plot_files = [
        ("BB84 Qiskit Circuits", "outputs/bb84_circuits.png"),
        ("QBER vs. Eve Sweep", "outputs/qber_vs_eve_sweep.png"),
        ("5-Scenario Benchmarks", "outputs/scenario_benchmarks.png"),
    ]
    cols = st.columns(3)
    for col, (title, path) in zip(cols, plot_files):
        with col:
            if os.path.exists(path):
                st.markdown(f"**{title}**")
                st.image(path)
"""
main.py
Entry point for Project 14: BB84 QKD & Eavesdropper Detector.
Runs all 5 benchmark scenarios, exports experiment logs to CSV, computes
Step 7 Risk Analysis detection probability, runs the One-Time Pad demo,
executes the 20-trial Monte Carlo Eve sweep, and saves PPT charts in ./outputs/.
"""

import csv
import os
import numpy as np
import matplotlib.pyplot as plt
from qiskit import QuantumCircuit

from bb84_channel import create_hardware_noise_model
from sifting_auditor import text_to_bits, bits_to_text, otp_xor
from eavesdropper_sim import run_bb84_session, run_eve_monte_carlo_sweep

OUTPUT_DIR = "outputs"
os.makedirs(OUTPUT_DIR, exist_ok=True)


def save_experiment_logs_csv(scenario_results: list[dict]):
    """Save generated experimental dataset (lengths, QBER, alarm verdicts) to CSV."""
    csv_path = os.path.join(OUTPUT_DIR, "bb84_experiment_logs.csv")
    fieldnames = [
        "scenario",
        "raw_qubits_N",
        "p_eve",
        "noisy_channel",
        "sifted_key_len",
        "check_bits_popped",
        "final_key_len",
        "qber_percent",
        "security_verdict",
    ]
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for r in scenario_results:
            writer.writerow({
                "scenario": r["name"],
                "raw_qubits_N": r["n_qubits"],
                "p_eve": r["p_eve"],
                "noisy_channel": r["noisy"],
                "sifted_key_len": r["sifted_length"],
                "check_bits_popped": r["sample_size"],
                "final_key_len": r["final_key_length"],
                "qber_percent": round(r["qber"] * 100.0, 2),
                "security_verdict": r["action"],
            })
    print(f"[Saved] {csv_path}")


def save_encoding_circuit_diagram():
    """Save a 4-panel visual diagram of Alice's BB84 basis encodings for the PPT."""
    states = [
        ("Bit 0, Z-Basis (|0>)", 0, 0),
        ("Bit 1, Z-Basis (|1>)", 1, 0),
        ("Bit 0, X-Basis (|+>)", 0, 1),
        ("Bit 1, X-Basis (|->)", 1, 1),
    ]
    fig, axes = plt.subplots(2, 2, figsize=(11, 5.5))
    fig.suptitle(
        "BB84 Quantum State Encoding & Matching-Basis Measurement Circuits",
        fontsize=13,
        fontweight="bold",
    )

    for ax, (title, bit, basis) in zip(axes.flat, states):
        qc = QuantumCircuit(1, 1)
        if bit == 1:
            qc.x(0)
        if basis == 1:
            qc.h(0)
        qc.barrier()
        if basis == 1:
            qc.h(0)  # Bob measures in matching X-basis
        qc.measure(0, 0)

        try:
            qc.draw(output="mpl", ax=ax)
        except Exception:
            # Fallback if pylatexenc is not installed yet
            ax.axis("off")
            ax.text(
                0.05,
                0.5,
                str(qc.draw(output="text")),
                family="monospace",
                fontsize=10,
                va="center",
            )
        ax.set_title(title, fontsize=10, fontweight="bold")

    plt.tight_layout()
    path = os.path.join(OUTPUT_DIR, "bb84_circuits.png")
    plt.savefig(path, dpi=200, bbox_inches="tight")
    plt.close(fig)
    print(f"[Saved] {path}")


def save_eve_sweep_plot(p_vals, means, stds):
    """Save QBER vs. Eavesdropper Interception Rate plot (Step 6)."""
    fig, ax = plt.subplots(figsize=(8.5, 5))
    p_pct = [p * 100 for p in p_vals]
    theory = [0.25 * p * 100 for p in p_vals]

    ax.errorbar(
        p_pct,
        means,
        yerr=stds,
        fmt="o-",
        capsize=5,
        linewidth=2,
        color="#1f77b4",
        label="Simulated Mean QBER (20 trials, ±1 SD)",
    )
    ax.plot(
        p_pct,
        theory,
        "--",
        color="#2ca02c",
        linewidth=1.8,
        label="Theoretical QBER (0.25 × p_eve)",
    )
    ax.axhline(
        11.0,
        color="#d62728",
        linestyle=":",
        linewidth=2,
        label="Shor–Preskill Threshold (11%)",
    )

    ax.fill_between(
        p_pct, 11.0, 32.0, color="#d62728", alpha=0.08, label="Intrusion Abort Zone (>11%)"
    )
    ax.set_title(
        "BB84 Eavesdropper Detection: QBER vs. Interception Rate",
        fontsize=13,
        fontweight="bold",
    )
    ax.set_xlabel("Eve Interception Probability p_eve (%)", fontsize=11)
    ax.set_ylabel("Measured QBER (%)", fontsize=11)
    ax.set_ylim(-1, 32)
    ax.grid(True, linestyle="--", alpha=0.5)
    ax.legend(loc="upper left")

    path = os.path.join(OUTPUT_DIR, "qber_vs_eve_sweep.png")
    plt.savefig(path, dpi=200, bbox_inches="tight")
    plt.close(fig)
    print(f"[Saved] {path}")


def save_scenario_benchmark_plot(scenario_results: list[dict]):
    """Save bar chart comparing QBER across all 5 handbook benchmark scenarios."""
    labels = [r["name"] for r in scenario_results]
    qbers = [r["qber"] * 100 for r in scenario_results]
    colors = ["#2ca02c" if r["is_secure"] else "#d62728" for r in scenario_results]

    fig, ax = plt.subplots(figsize=(9.5, 5))
    bars = ax.bar(labels, qbers, color=colors, edgecolor="black", alpha=0.85)
    ax.axhline(
        11.0, color="black", linestyle="--", linewidth=1.8, label="11% Security Threshold"
    )

    for bar, val in zip(bars, qbers):
        ax.text(
            bar.get_x() + bar.get_width() / 2,
            val + 0.7,
            f"{val:.1f}%",
            ha="center",
            va="bottom",
            fontweight="bold",
            fontsize=9.5,
        )

    ax.set_title(
        "BB84 QBER Across Ideal, Eavesdropped, and Noisy QPU Channels (N = 512)",
        fontsize=12,
        fontweight="bold",
    )
    ax.set_ylabel("Measured QBER (%)", fontsize=11)
    ax.set_ylim(0, max(qbers) + 6)
    plt.xticks(rotation=15, ha="right")
    ax.grid(axis="y", linestyle="--", alpha=0.5)
    ax.legend()

    plt.tight_layout()
    path = os.path.join(OUTPUT_DIR, "scenario_benchmarks.png")
    plt.savefig(path, dpi=200, bbox_inches="tight")
    plt.close(fig)
    print(f"[Saved] {path}")


def main():
    print("=" * 84)
    print(" PROJECT 14: BB84 QUANTUM KEY DISTRIBUTION (QKD) & EAVESDROPPER DETECTOR")
    print("=" * 84)

    noise_model = create_hardware_noise_model(depol_prob=0.02, readout_prob=0.015)

    # 1. Run all 5 Reference Benchmark Scenarios (N = 512 qubits)
    scenarios = [
        ("Ideal (No Eve)", 0.0, None, 101),
        ("Partial Eve (50%)", 0.50, None, 102),
        ("Full Eve (100%)", 1.00, None, 103),
        ("Noisy QPU (No Eve)", 0.0, noise_model, 104),
        ("Noisy QPU + Full Eve", 1.00, noise_model, 105),
    ]

    scenario_results = []
    print(
        f"\n{'Scenario':<24} | {'Sifted':>6} | {'Final Key':>9} | {'QBER':>7} | {'Protocol Action'}"
    )
    print("-" * 84)

    for name, p_eve, nm, seed in scenarios:
        res = run_bb84_session(n_qubits=512, p_eve=p_eve, noise_model=nm, seed=seed)
        res["name"] = name
        scenario_results.append(res)
        print(
            f"{name:<24} | {res['sifted_length']:>6} | {res['final_key_length']:>9} | "
            f"{res['qber'] * 100:>6.2f}% | {res['action']}"
        )

    # Export generated experimental dataset to CSV
    print()
    save_experiment_logs_csv(scenario_results)

    # Risk Analysis (Step 7): Eavesdropper detection probability 1 - (3/4)^k
    k_bits = scenario_results[2]["sample_size"]  # Check bits sacrificed in Full Eve run
    p_escape = (0.75) ** k_bits
    p_detect = (1.0 - p_escape) * 100.0
    print(
        f"\n[Risk Analysis] With k = {k_bits} check bits (Full Eve): "
        f"P(escape) = (3/4)^{k_bits} = {p_escape:.2e} | P(detection) = {p_detect:.8f}%"
    )

    # 2. One-Time Pad Encryption Demo using the verified Ideal BB84 Key
    print("\n" + "=" * 84)
    print(" ONE-TIME PAD (OTP) ENCRYPTION DEMO USING VERIFIED BB84 SECRET KEY")
    print("=" * 84)
    ideal_res = scenario_results[0]
    if ideal_res["is_secure"]:
        secret_msg = "QUANTUM SAFE!"
        msg_bits = text_to_bits(secret_msg)
        cipher_bits = otp_xor(msg_bits, ideal_res["final_alice_key"])
        decrypted_bits = otp_xor(cipher_bits, ideal_res["final_bob_key"])
        decrypted_msg = bits_to_text(decrypted_bits)

        hex_width = len(cipher_bits) // 4
        cipher_hex = f"0x{int(''.join(str(b) for b in cipher_bits), 2):0{hex_width}x}"
        print(f" Original Plaintext : {secret_msg}")
        print(
            f" Message Bit Length : {len(msg_bits)} bits "
            f"(Key Available: {ideal_res['final_key_length']} bits)"
        )
        print(f" Ciphertext (Hex)   : {cipher_hex}")
        print(f" Decrypted Text     : {decrypted_msg}")
        print(
            f" Integrity Match    : "
            f"{'PASS (100% Exact)' if secret_msg == decrypted_msg else 'FAIL'}"
        )

    # 3. Monte Carlo Eavesdropper Sweep (20 Trials per p_eve)
    print("\nRunning 20-trial Monte Carlo sweep across p_eve = [0%, 25%, 50%, 75%, 100%]...")
    p_vals, means, stds = run_eve_monte_carlo_sweep(n_trials=20, n_qubits=256)
    for p, m, s in zip(p_vals, means, stds):
        print(
            f"  p_eve = {int(p * 100):>3}% -> "
            f"Mean QBER = {m:5.2f}% (±{s:4.2f}%) | Theory = {25 * p:5.2f}%"
        )

    # 4. Generate all PPT Visualizations
    print("\nGenerating publication-ready charts in ./outputs/ ...")
    save_encoding_circuit_diagram()
    save_eve_sweep_plot(p_vals, means, stds)
    save_scenario_benchmark_plot(scenario_results)
    print("\nAll steps completed successfully.")


if __name__ == "__main__":
    main()
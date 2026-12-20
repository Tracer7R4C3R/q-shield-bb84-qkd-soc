import csv
import time
from pathlib import Path
import numpy as np

from bb84_channel import create_hardware_noise_model
from eavesdropper_sim import run_bb84_session

# Pre-fixed experimental parameters (chosen before running — no seed cherry-picking)
N_QUBITS = 2048
TRIALS = 30
OUT_CSV = Path("outputs/bb84_averaged_benchmarks.csv")


def extract_qber_percent(res: dict) -> float:
    """Handle either fractional 'qber' (0.125) or 'qber_percent' (12.5)."""
    if "qber_percent" in res:
        return float(res["qber_percent"])
    val = float(res["qber"])
    return val * 100.0 if val <= 1.0 else val


def main():
    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    noise = create_hardware_noise_model()

    scenarios = [
        ("Ideal (No Eve)", 0.0, None, "0.0%"),
        ("Partial Eve (50%)", 0.5, None, "~12.5%"),
        ("Full Eve (100%)", 1.0, None, "~25.0%"),
        ("Noisy QPU (No Eve)", 0.0, noise, "~2-5%"),
        ("Noisy QPU + Full Eve", 1.0, noise, "~26.8%"),
    ]

    print(f"\nRunning {TRIALS}-trial averaged BB84 benchmark (N = {N_QUBITS} photons/trial)...")
    print("=" * 94)
    print(
        f"{'Scenario':<24} | {'Mean Sifted':>11} | {'Mean QBER ± 1σ':>17} | {'Theory':>7} | {'Alarm %':>7} | Verdict"
    )
    print("-" * 94)

    csv_rows = []
    t_start = time.time()

    for i, (name, p_eve, nm, theory) in enumerate(scenarios):
        qbers = []
        sifted = []
        alarms = 0

        for t in range(TRIALS):
            seed = 9000 + i * 100 + t
            res = run_bb84_session(N_QUBITS, p_eve, nm, seed=seed)
            q_pct = extract_qber_percent(res)
            qbers.append(q_pct)
            sifted.append(int(res.get("sifted_length", 0)))
            if res.get("is_secure") is False or q_pct > 11.0:
                alarms += 1

        mean_q = float(np.mean(qbers))
        std_q = float(np.std(qbers))
        mean_s = int(round(float(np.mean(sifted))))
        alarm_rate = (alarms / TRIALS) * 100.0
        verdict = "ACCEPT KEY" if mean_q <= 11.0 else "ABORT & ALERT"

        print(
            f"{name:<24} | {mean_s:>9} b | {mean_q:>6.2f}% ± {std_q:<5.2f}% | {theory:>7} | {alarm_rate:>6.1f}% | {verdict}"
        )
        csv_rows.append(
            {
                "scenario": name,
                "n_qubits": N_QUBITS,
                "trials": TRIALS,
                "mean_sifted_bits": mean_s,
                "mean_qber_percent": round(mean_q, 2),
                "std_qber_percent": round(std_q, 2),
                "handbook_theory": theory,
                "alarm_trigger_rate_percent": round(alarm_rate, 1),
                "verdict": verdict,
            }
        )

    with OUT_CSV.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(csv_rows[0].keys()))
        writer.writeheader()
        writer.writerows(csv_rows)

    elapsed = time.time() - t_start
    print("=" * 94)
    print(f"[Saved] {OUT_CSV} (completed in {elapsed:.1f}s)")


if __name__ == "__main__":
    main()
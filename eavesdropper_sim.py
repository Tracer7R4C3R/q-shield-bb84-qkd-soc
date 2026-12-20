"""
eavesdropper_sim.py
Models Eve's intercept-resend attack on the quantum channel and runs
a multi-trial Monte Carlo sweep across interception probabilities p_eve.
"""

import numpy as np
from qiskit import QuantumCircuit
from qiskit.primitives import StatevectorSampler

from bb84_channel import (
    generate_random_bits_and_bases,
    encode_message,
    measure_message,
)
from sifting_auditor import sift_keys, audit_qber_and_finalize_key


def eve_intercept_resend(
    circuits: list[QuantumCircuit],
    p_eve: float,
    rng: np.random.Generator,
    seed: int = 101,
) -> list[QuantumCircuit]:
    """
    Step 6: Eve intercepts each flying qubit with probability p_eve,
    measures it in a random Z/X basis, and prepares a fresh replacement
    qubit in her measured state to forward to Bob.
    """
    if p_eve <= 0.0:
        return circuits

    n_qubits = len(circuits)
    intercept_mask = rng.random(n_qubits) < p_eve
    intercept_indices = np.where(intercept_mask)[0]

    if len(intercept_indices) == 0:
        return circuits

    eve_bases = rng.integers(0, 2, size=len(intercept_indices))
    eve_measure_circuits = []

    for idx, e_basis in zip(intercept_indices, eve_bases):
        c = circuits[idx].copy()
        if e_basis == 1:
            c.h(0)
        c.measure_all()
        eve_measure_circuits.append(c)

    # Batch-simulate Eve's single-shot interceptions
    sampler = StatevectorSampler(seed=seed)
    results = sampler.run(eve_measure_circuits, shots=1).result()
    eve_bits = [int(res.data.meas.get_bitstrings()[0]) for res in results]

    # Build replacement circuits for intercepted qubits
    replacement_circuits = encode_message(np.array(eve_bits), eve_bases)
    channel_circuits = list(circuits)
    for idx, repl_qc in zip(intercept_indices, replacement_circuits):
        channel_circuits[idx] = repl_qc

    return channel_circuits


def run_bb84_session(
    n_qubits: int = 512,
    p_eve: float = 0.0,
    noise_model=None,
    seed: int = 42,
) -> dict:
    """Execute one complete end-to-end BB84 QKD session."""
    rng = np.random.default_rng(seed)

    # 1. Alice generates bits/bases and encodes qubits
    alice_bits, alice_bases = generate_random_bits_and_bases(n_qubits, rng)
    alice_circuits = encode_message(alice_bits, alice_bases)

    # 2. Quantum channel (with optional Eve interception)
    channel_circuits = eve_intercept_resend(
        alice_circuits, p_eve=p_eve, rng=rng, seed=seed + 1000
    )

    # 3. Bob generates random bases and measures incoming qubits
    _, bob_bases = generate_random_bits_and_bases(n_qubits, rng)
    bob_bits = measure_message(
        channel_circuits, bob_bases, noise_model=noise_model, seed=seed + 2000
    )

    # 4. Basis sifting & 5. QBER audit
    alice_sifted, bob_sifted = sift_keys(alice_bases, bob_bases, alice_bits, bob_bits)
    audit = audit_qber_and_finalize_key(alice_sifted, bob_sifted, rng=rng)
    audit["n_qubits"] = n_qubits
    audit["p_eve"] = p_eve
    audit["noisy"] = noise_model is not None
    return audit


def run_eve_monte_carlo_sweep(
    p_eve_values=(0.0, 0.25, 0.50, 0.75, 1.0),
    n_trials: int = 20,
    n_qubits: int = 256,
):
    """Step 6: Run 20 Monte Carlo trials per p_eve to verify linear QBER = 0.25 * p_eve."""
    mean_qbers = []
    std_qbers = []

    for p_idx, p_eve in enumerate(p_eve_values):
        trial_qbers = []
        for trial in range(n_trials):
            res = run_bb84_session(
                n_qubits=n_qubits,
                p_eve=p_eve,
                noise_model=None,
                seed=5000 + p_idx * 100 + trial,
            )
            trial_qbers.append(res["qber"] * 100.0)
        mean_qbers.append(float(np.mean(trial_qbers)))
        std_qbers.append(float(np.std(trial_qbers)))

    return list(p_eve_values), mean_qbers, std_qbers
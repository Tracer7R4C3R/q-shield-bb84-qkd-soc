"""
bb84_channel.py
Handles random bit/basis generation, Alice's quantum encoding,
Bob's measurement (ideal StatevectorSampler & noisy AerSimulator),
and hardware noise modeling.
"""

import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit.primitives import StatevectorSampler
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error, ReadoutError


def generate_random_bits_and_bases(n_qubits: int, rng: np.random.Generator):
    """Step 1: Generate random 0/1 bits and random bases (0 = Z-basis, 1 = X-basis)."""
    bits = rng.integers(0, 2, size=n_qubits)
    bases = rng.integers(0, 2, size=n_qubits)
    return bits, bases


def encode_message(bits: np.ndarray, bases: np.ndarray) -> list[QuantumCircuit]:
    """
    Step 2: Alice encodes each classical bit into a 1-qubit circuit.
      - Z-basis (0): bit 0 -> |0>, bit 1 -> |1> (apply X)
      - X-basis (1): bit 0 -> |+> (apply H), bit 1 -> |-> (apply X then H)
    An identity gate between barriers marks channel transmission so noisy
    simulators apply channel depolarization uniformly to all four states.
    """
    circuits = []
    for bit, basis in zip(bits, bases):
        qc = QuantumCircuit(1)
        if bit == 1:
            qc.x(0)
        if basis == 1:
            qc.h(0)
        qc.barrier(label="Channel")
        qc.id(0)
        qc.barrier()
        circuits.append(qc)
    return circuits


def create_hardware_noise_model(depol_prob: float = 0.02, readout_prob: float = 0.015) -> NoiseModel:
    """
    Step 7: Realistic QPU/channel noise model combining 2% depolarizing error
    on channel transmission with 1.5% symmetric readout error (~2.5% baseline QBER).
    """
    noise_model = NoiseModel()
    channel_err = depolarizing_error(depol_prob, 1)
    noise_model.add_all_qubit_quantum_error(channel_err, ["id"])

    ro_err = ReadoutError([
        [1.0 - readout_prob, readout_prob],
        [readout_prob, 1.0 - readout_prob],
    ])
    noise_model.add_all_qubit_readout_error(ro_err)
    return noise_model


def measure_message(
    circuits: list[QuantumCircuit],
    bob_bases: np.ndarray,
    noise_model: NoiseModel | None = None,
    seed: int = 42,
) -> np.ndarray:
    """
    Step 3: Bob measures each incoming qubit in his randomly chosen basis.
      - If bob_bases[i] == 1 (X-basis), append H before Z-basis measurement.
      - Executes all N circuits in a single batch with shots=1 per qubit.
    """
    measured_circuits = []
    for qc, basis in zip(circuits, bob_bases):
        c = qc.copy()
        if basis == 1:
            c.h(0)
        c.measure_all()
        measured_circuits.append(c)

    if noise_model is None:
        # Ideal noiseless execution via Qiskit v2 StatevectorSampler
        sampler = StatevectorSampler(seed=seed)
        job = sampler.run(measured_circuits, shots=1)
        results = job.result()
        bob_bits = [int(res.data.meas.get_bitstrings()[0]) for res in results]
    else:
        # Noisy hardware execution via AerSimulator (optimization_level=0 keeps channel id gate)
        sim_noise = AerSimulator(noise_model=noise_model, seed_simulator=seed)
        transpiled = transpile(measured_circuits, sim_noise, optimization_level=0)
        job = sim_noise.run(transpiled, shots=1)
        result = job.result()
        bob_bits = [int(next(iter(result.get_counts(i).keys()))) for i in range(len(transpiled))]

    return np.array(bob_bits, dtype=int)
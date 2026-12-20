"""
sifting_auditor.py
Handles classical basis sifting, public QBER verification (popping check bits),
intrusion alerting (11% Shor-Preskill threshold), and One-Time Pad encryption.
"""

import numpy as np

SHOR_PRESKILL_THRESHOLD = 0.11  # 11% theoretical QBER security limit


def sift_keys(
    alice_bases: np.ndarray,
    bob_bases: np.ndarray,
    alice_bits: np.ndarray,
    bob_bits: np.ndarray,
):
    """Step 4: Keep only bit positions where Alice and Bob chose the same basis."""
    matching_mask = alice_bases == bob_bases
    alice_sifted = alice_bits[matching_mask].tolist()
    bob_sifted = bob_bits[matching_mask].tolist()
    return alice_sifted, bob_sifted


def audit_qber_and_finalize_key(
    alice_sifted: list[int],
    bob_sifted: list[int],
    rng: np.random.Generator,
    sample_fraction: float = 0.25,
    threshold: float = SHOR_PRESKILL_THRESHOLD,
) -> dict:
    """
    Step 5: Randomly sample a fraction of sifted bits to compare publicly.
    CRITICAL: Pop/remove all sampled check bits from the final secret keys.
    """
    n_sifted = len(alice_sifted)
    sample_size = max(1, int(n_sifted * sample_fraction))

    # Select random indices to sacrifice for public QBER check
    sample_indices = sorted(
        rng.choice(n_sifted, size=sample_size, replace=False).tolist(),
        reverse=True,  # Reverse order so .pop(idx) does not shift remaining indices
    )

    alice_remaining = list(alice_sifted)
    bob_remaining = list(bob_sifted)
    mismatches = 0

    for idx in sample_indices:
        a_bit = alice_remaining.pop(idx)
        b_bit = bob_remaining.pop(idx)
        if a_bit != b_bit:
            mismatches += 1

    qber = mismatches / sample_size
    is_secure = qber <= threshold
    action = (
        "ACCEPT KEY (Channel Secure)"
        if is_secure
        else "ABORT & ALERT (Intrusion Detected!)"
    )

    # Check actual agreement on remaining secret key (for benchmark reporting)
    key_mismatches = sum(a != b for a, b in zip(alice_remaining, bob_remaining))

    return {
        "sifted_length": n_sifted,
        "sample_size": sample_size,
        "sample_mismatches": mismatches,
        "qber": qber,
        "threshold": threshold,
        "is_secure": is_secure,
        "action": action,
        "final_key_length": len(alice_remaining),
        "final_alice_key": alice_remaining,
        "final_bob_key": bob_remaining,
        "final_key_match_rate": 1.0 - (key_mismatches / max(1, len(alice_remaining))),
    }


def text_to_bits(message: str) -> list[int]:
    """Convert an ASCII string into a flat list of 0/1 bits (8 bits per char)."""
    return [int(b) for char in message for b in format(ord(char), "08b")]


def bits_to_text(bits: list[int]) -> str:
    """Convert a list of 0/1 bits (length multiple of 8) back into an ASCII string."""
    chars = []
    for i in range(0, len(bits), 8):
        byte_str = "".join(str(b) for b in bits[i : i + 8])
        chars.append(chr(int(byte_str, 2)))
    return "".join(chars)


def otp_xor(data_bits: list[int], key_bits: list[int]) -> list[int]:
    """Step 7: Bitwise XOR encryption/decryption using verified BB84 secret key bits."""
    if len(key_bits) < len(data_bits):
        raise ValueError(
            f"Key too short ({len(key_bits)} bits) for message ({len(data_bits)} bits). "
            "Increase N qubits."
        )
    return [d ^ k for d, k in zip(data_bits, key_bits[: len(data_bits)])]
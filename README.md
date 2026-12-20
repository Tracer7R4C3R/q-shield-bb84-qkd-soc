<div align="center">

# Q-SHIELD // BB84 Quantum Key Distribution SOC

**Interactive Quantum Key Distribution (QKD) & Eavesdropper Detection Platform built with IBM Qiskit SDK v2.x, FastAPI, and React**

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Qiskit](https://img.shields.io/badge/Qiskit-SDK%20v2.x-6929C4?style=for-the-badge&logo=qiskit&logoColor=white)](https://www.ibm.com/quantum/qiskit)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-Vite%20%2B%20Tailwind-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Internship](https://img.shields.io/badge/1M1B-Quantum%20Computing%20Internship-f59e0b?style=for-the-badge)](#author--academic-credentials)

[Overview](#overview) • [Web App Preview](#web-app-interface-preview) • [Python CLI Plots](#python-cli-mainpy-quantum-plots--circuits) • [Benchmark Results](#benchmark-results) • [Run Python CLI](#option-1-run-python-cli--benchmarks-mainpy) • [Run Web App](#option-2-run-the-full-stack-soc-web-app) • [Structure](#project-structure)

</div>

---

## Overview

**Q-SHIELD** is an end-to-end simulation and Security Operations Center (SOC) for the **BB84 Quantum Key Distribution protocol**, developed for the **1M1B Quantum Computing Internship**.

Every photon is prepared in random rectilinear ($Z$: $\vert{}0\rangle, \vert{}1\rangle$) or diagonal ($X$: $\vert{}+\rangle, \vert{}-\rangle$) bases, optionally intercepted by an adversary (**Eve**) via intercept–resend collapse, passed through a configurable **Qiskit Aer `NoiseModel`** (depolarizing + readout errors), and measured on **IBM Qiskit `AerSimulator`** (`shots=1` per qubit). The system automatically enforces the **Shor–Preskill 11% QBER security bound**—unlocking a live **One-Time Pad (OTP) Vault** when safe or aborting the channel with an animated siren alert on breach.

---

## Key Features

### Quantum Protocol & Physics Engine (`Qiskit SDK v2.x`)
* **True Single-Photon BB84 Simulation:** Conjugate $Z/X$ basis preparation, transmission, and ~50% basis sifting.
* **Intercept–Resend Eavesdropper Model:** Tunable interception probability ($p_{\text{eve}} \in [0\%, 100\%]$) verifying the theoretical disturbance law $Q = 0.25 \times p_{\text{eve}}$.
* **Hardware Noise Differentiation:** Configurable QPU `NoiseModel` (2% depolarizing + 1.5% readout error) showing benign hardware noise (~3% QBER) remains separable from active attacks (>11% QBER).
* **Shor–Preskill Capacity Metrics:** Live computation of secret key capacity $1 - 2h_2(Q)$, Eve's mutual information $h_2(Q)$, and finite-key escape probability $P(\text{escape}) = (3/4)^k$.

### Interactive SOC Dashboard (`React + FastAPI`)
* **1M1B Evaluation Cover & Evaluator Guide:** Built-in showcase cover with an interactive **Evaluator Guide** modal containing formulas, handbook benchmarks, rubric jump links, and printable PDF reports.
* **01 · BB84 Channel:** Cockpit-style **QBER Intrusion Radar** with animated emergency siren breach alerts, 12-photon telemetry inspector (Bloch sphere & Qiskit circuit view), BB84 Time Machine stepper, Baseline A/B comparator, and live SOC audit log.
* **02 · OTP Vault:** Verified One-Time Pad XOR encryption/decryption backed by the sifted BB84 key—locks automatically whenever QBER exceeds 11%.
* **03 · Monte Carlo:** Multi-trial sweeps ($N \in \{256, 512, 1024\}$) plotting Mean QBER $\pm 1\sigma$ confidence bands, empirical alarm detection probability vs. $p_{\text{eve}}$, 20-trial averaged benchmarks, and CSV export.
* **04 · Verification:** Automated pass/fail security assertions, 2D noise-vs-attack stress matrix, and optical fiber link physics lab.
* **Global Theme & Typography Studio:** 6 full-app color palettes and a live `Aa · Style` typography studio (font family, 1–100 scale, bold/italic/underline, and word case) synced across both views.

---

## Web App Interface Preview

| 1M1B Showcase Cover | 01 · BB84 Channel & Siren QBER Radar |
| :---: | :---: |
| ![1M1B Showcase Cover](outputs/01-showcase-cover.png) | ![BB84 Channel Siren Radar](outputs/02-bb84-channel-siren.png) |

| 02 · OTP Vault & Wiretap Proof | 03 · Monte Carlo & Detection Curves |
| :---: | :---: |
| ![OTP Vault](outputs/03-otp-vault.png) | ![Monte Carlo Analytics](outputs/04-monte-carlo.png) |

---

## Python CLI (`main.py`) Quantum Plots & Circuits

Running `python main.py` generates reproducible Qiskit circuit diagrams, QBER sweep curves, scenario comparison charts, and raw CSV experiment logs directly into `outputs/`:

### BB84 Qiskit Quantum Circuits
![BB84 Qiskit Circuits](outputs/bb84_circuits.png)

### QBER Sweep vs. Eve Rate & 5-Scenario Benchmarks
| QBER vs. Eve Interception Sweep | 5-Scenario Handbook Benchmarks |
| :---: | :---: |
| ![QBER vs Eve Sweep](outputs/qber_vs_eve_sweep.png) | ![Scenario Benchmarks](outputs/scenario_benchmarks.png) |

**Exported CSV Datasets:**
* [`outputs/bb84_averaged_benchmarks.csv`](outputs/bb84_averaged_benchmarks.csv) — Multi-trial averaged Mean QBER $\pm 1\sigma$ & alarm rates
* [`outputs/bb84_experiment_logs.csv`](outputs/bb84_experiment_logs.csv) — Detailed `main.py` simulation session logs

---

## Benchmark Results

Multi-trial Monte Carlo benchmarks ($N = 512$ raw photons/trial, 25% check-bit audit) confirm convergence to BB84 theoretical bounds:

| Scenario | Sifted Key | Handbook Theory | Multi-Trial Mean QBER | Security Verdict |
| :--- | :---: | :---: | :---: | :---: |
| **Ideal (No Eve)** | ~256 bits | `0.00%` | `0.00% ± 0.00%` | **ACCEPT KEY** |
| **Partial Eve (50%)** | ~256 bits | `~12.50%` | `12.69% ± 2.80%` | **ABORT & ALERT** |
| **Full Eve (100%)** | ~256 bits | `~25.00%` | `25.64% ± 2.90%` | **ABORT & ALERT** |
| **Noisy QPU (2% Depol + 1.5% RO)** | ~256 bits | `~2–5%` | `3.08% ± 1.40%` | **ACCEPT KEY** |
| **Noisy QPU + Full Eve (100%)** | ~256 bits | `~26.80%` | `25.61% – 27.27%` | **ABORT & ALERT** |

---

## Prerequisites

* **Python 3.10+**
* **Node.js 18+ & npm** (required only for the React Web App)
* **Git**

---

## Installation & Setup

### 1. Clone the Repository

```bash
git clone [https://github.com/Tracer7R4C3R/q-shield-bb84-qkd-soc.git](https://github.com/Tracer7R4C3R/q-shield-bb84-qkd-soc.git)
cd q-shield-bb84-qkd-soc
```

### 2. Create a Python Virtual Environment & Install Backend Dependencies

**Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install --upgrade pip
pip install -r requirements.txt
```

**macOS / Linux:**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

---

## Option 1: Run Python CLI & Benchmarks (`main.py`)

Run the standalone Qiskit BB84 simulation and regenerate the circuit/benchmark plots in `outputs/` (no Node.js required):

```powershell
# Ensure your virtual environment (.venv) is active
python main.py
```

Run the 30-trial averaged Monte Carlo benchmark script ($N = 2048$ photons/trial) to refresh `outputs/bb84_averaged_benchmarks.csv`:

```powershell
python table_avg.py
```

---

## Option 2: Run the Full-Stack SOC Web App

Launch the **FastAPI Qiskit backend** (`port 8000`) and the **React Vite frontend** (`port 5173`) in two terminals:

### Terminal 1 — Start FastAPI Backend (`port 8000`)

```powershell
cd q-shield-bb84-qkd-soc
.\.venv\Scripts\Activate.ps1
uvicorn api_server:app --reload --port 8000
```

> API server runs at `http://127.0.0.1:8000` (interactive Swagger docs at `http://127.0.0.1:8000/docs`).

### Terminal 2 — Install & Start React Frontend (`port 5173`)

```powershell
cd q-shield-bb84-qkd-soc\web-ui
npm install
npm run dev
```

> Open **`http://localhost:5173`** in your browser.
>
> To build for production, run `npm run build` inside `web-ui/`.

### Keyboard Shortcuts (Inside SOC Dashboard)
* **`0`** — Return to 1M1B Showcase Cover
* **`1` – `5`** — Instant Handbook Scenario Presets
* **`Ctrl + K`** — Open Command Palette
* **`G`** — Launch Guided 4-Act Viva Presenter
* **`L`** — Toggle Live Telemetry Auto-Pulse
* **`P`** — Toggle Full-Width Demo / Projector Mode
* **`R`** — Re-run Current BB84 Channel

---

## Project Structure

```text
q-shield-bb84-qkd-soc/
├── main.py                              # Standalone Python CLI & Matplotlib plot generator
├── bb84_channel.py                      # Qiskit BB84 circuit builder & QPU NoiseModel
├── eavesdropper_sim.py                  # BB84 session runner & intercept-resend simulation
├── table_avg.py                         # 30-trial Monte Carlo benchmark & CSV exporter
├── api_server.py                        # FastAPI REST backend serving live Qiskit telemetry
├── requirements.txt                     # Python dependencies
├── .gitignore                           # Excludes .venv, .agents, .claude, node_modules & dist
├── outputs/                             # Generated plots, CSV logs & web app screenshots
│   ├── 01-showcase-cover.png
│   ├── 02-bb84-channel-siren.png
│   ├── 03-otp-vault.png
│   ├── 04-monte-carlo.png
│   ├── bb84_circuits.png
│   ├── qber_vs_eve_sweep.png
│   ├── scenario_benchmarks.png
│   ├── bb84_averaged_benchmarks.csv
│   └── bb84_experiment_logs.csv
└── web-ui/                              # React + Vite + Tailwind CSS SOC Frontend
    ├── package.json
    └── src/
        ├── App.jsx                      # Dual-view workspace, global theme & typography state
        ├── themeConfig.js               # 6 synchronized full-app color palettes
        └── components/
            ├── InternshipShowcase.jsx
            ├── EvaluatorNavBar.jsx
            ├── ProjectDossierModal.jsx
            ├── TypographyControl.jsx
            ├── QberRadialGauge.jsx
            ├── AnalyticsPanel.jsx
            ├── VaultPanel.jsx
            ├── QuantumChannelVisualizer.jsx
            ├── Bb84TimeMachine.jsx
            ├── PhotonInspectorDrawer.jsx
            ├── StressTestSuite.jsx
            └── QuantumPhysicsLab.jsx
```

---

## Author & Academic Credentials

* **Name:** Kotla Sai Siddhardha
* **Enrollment No.:** A86605223037
* **Program:** B.Tech in Computer Science & Engineering
* **University:** Amity University Bengaluru
* **Track:** 1M1B Quantum Computing Internship
* **GitHub:** [@Tracer7R4C3R](https://github.com/Tracer7R4C3R)
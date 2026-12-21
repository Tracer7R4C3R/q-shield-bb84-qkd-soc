<div align="center">

# Q-SHIELD // BB84 Quantum Key Distribution SOC

**Adversarial Quantum Key Distribution (QKD) Telemetry, Shor–Preskill Intrusion Radar & One-Time Pad Security Operations Center**

[![Live React SOC](https://img.shields.io/badge/Live%20React%20SOC-Vercel%20Production-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://q-shield-bb84-qkd-soc.vercel.app/)
[![Streamlit App](https://static.streamlit.io/badges/streamlit_badge_black_white.svg)](https://q-shield-bb84-qkd-soc.streamlit.app/)
[![Backend API](https://img.shields.io/badge/API-Render%20FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://q-shield-bb84-qkd-soc.onrender.com/api/health)
[![Run in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Tracer7R4C3R/q-shield-bb84-qkd-soc/blob/main/Q_SHIELD_CLI_Runner.ipynb)
[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/Tracer7R4C3R/q-shield-bb84-qkd-soc)

[![Qiskit](https://img.shields.io/badge/Qiskit-SDK%20v2.x-6929C4?style=for-the-badge&logo=qiskit&logoColor=white)](https://www.ibm.com/quantum/qiskit)
[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![React](https://img.shields.io/badge/React-Vite%20%2B%20Tailwind-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Internship](https://img.shields.io/badge/1M1B-Quantum%20Computing%20Internship-f59e0b?style=for-the-badge)](#author--academic-credentials)

**[Evaluator Access Hub](#evaluator-access-hub-choose-any-platform)** • [Architecture](#system-architecture--deployment-topology) • [Threat Model](#cryptographic-threat-model--security-bounds) • [Web App Preview](#web-app-interface-preview) • [Benchmarks](#benchmark-results) • [Local Setup](#local-setup--reproducibility) • [Structure](#project-structure)

</div>

---

## Executive Summary

**Q-SHIELD** is a full-stack **BB84 Quantum Key Distribution (QKD) Security Operations Center (SOC)** engineered with **IBM Qiskit SDK v2.x (`AerSimulator`)**, **FastAPI**, **React (Vite)**, and **Streamlit** for the **1M1B Quantum Computing Internship**.

Every photon is prepared in random conjugate bases—rectilinear ($Z$: $\vert 0 \rangle, \vert 1 \rangle$) or diagonal ($X$: $\vert + \rangle, \vert - \rangle$)—optionally intercepted by an adversary (**Eve**) via intercept–resend collapse, propagated through a configurable **Qiskit Aer `NoiseModel`** (depolarizing + readout error channels), and measured on `AerSimulator` (`shots=1` per qubit). The platform automatically enforces the **Shor–Preskill 11.00% QBER security bound**, unlocking a verified **One-Time Pad (OTP) Vault** when secure or aborting key distribution with a breach alert when compromised.

---

## Evaluator Access Hub (Choose Any Platform)

Evaluators can inspect and run **Q-SHIELD** using whichever workflow is most convenient—no local installation required for the top four options:

| Evaluation Mode | Access Link / Command | Best For |
| :--- | :--- | :--- |
| **1. Live React SOC (Vercel + Render)** | **[Launch Q-SHIELD Live SOC](https://q-shield-bb84-qkd-soc.vercel.app/)** | Full interactive SOC cockpit, siren QBER radar, Bloch inspector, OTP Vault & Evaluator Guide |
| **2. Live Python Dashboard (Streamlit)** | **[Launch Streamlit SOC](https://q-shield-bb84-qkd-soc.streamlit.app/)** or `streamlit run streamlit_app.py` | Pure-Python Qiskit UI running BB84 radar, OTP Vault, live Monte Carlo sweeps & `outputs/` artifacts |
| **3. One-Click Notebook (Google Colab)** | **[Run `main.py` & `table_avg.py` in Colab](https://colab.research.google.com/github/Tracer7R4C3R/q-shield-bb84-qkd-soc/blob/main/Q_SHIELD_CLI_Runner.ipynb)** | Executing both Python CLI scripts in browser with inline circuit plots & CSV tables |
| **4. Cloud Terminal (GitHub Codespaces)** | **[Open in Codespaces](https://codespaces.new/Tracer7R4C3R/q-shield-bb84-qkd-soc)** → `pip install -r requirements.txt && MPLBACKEND=Agg python main.py` | Full VS Code environment in the browser |
| **5. Live Backend Health Probe** | **[Check Render API Health](https://q-shield-bb84-qkd-soc.onrender.com/api/health)** | Verifying live Qiskit v2.x FastAPI container status |

> *Cold-Start Note:* The Render free-tier backend (`0.1 CPU`, `512 MB RAM`) suspends when idle. On the first Vercel SOC request, allow **~30–50 seconds** for the badge to transition from `OFFLINE` to `LIVE`.

---

## System Architecture & Deployment Topology

```text
+--------------------------------------------+       HTTPS / JSON (CORS)       +--------------------------------------------+
|          React + Vite SOC Frontend         |  -----------------------------> |        FastAPI + Qiskit Backend          |
|    https://q-shield-bb84-qkd-soc           |                                 |    https://q-shield-bb84-qkd-soc           |
|             .vercel.app/                   |  <----------------------------- |             .onrender.com                  |
|  - VITE_API_BASE = .../api                 |  CORS_ORIGINS pinned strictly   |  - /api/health, /api/simulate, /api/otp    |
|  - Intrusion Radar, OTP Vault,             |  to Vercel production origin    |  - /api/sweep, /api/benchmarks             |
|    Monte Carlo & Evaluator Guide           |                                 |  - IBM Qiskit SDK v2.x + AerSimulator      |
+--------------------------------------------+                                 +--------------------------------------------+

+--------------------------------------------+
|       Streamlit Python SOC App             |  --> Direct in-process Qiskit SDK v2.x + AerSimulator execution
|   streamlit_app.py (Local / Cloud)         |  --> Live QBER Radar, OTP Vault, Monte Carlo Sweep & outputs/ viewer
+--------------------------------------------+
```

| Layer | Stack | Deployment Platform | Production Configuration |
| :--- | :--- | :--- | :--- |
| **Frontend SOC** | React, Vite, Tailwind CSS | Vercel (`web-ui`) | `VITE_API_BASE=https://q-shield-bb84-qkd-soc.onrender.com/api` |
| **QKD Compute API** | FastAPI, Qiskit SDK v2.x, AerSimulator | Render (root `.`) | `uvicorn api_server:app --host 0.0.0.0 --port $PORT` |
| **Python Dashboard** | Streamlit, Qiskit SDK v2.x, Matplotlib | Streamlit Community Cloud | Main file: `streamlit_app.py` |
| **Origin Security** | FastAPI `CORSMiddleware` | Render | `CORS_ORIGINS=https://q-shield-bb84-qkd-soc.vercel.app` |

---

## Cryptographic Threat Model & Security Bounds

- **Intercept–Resend Disturbance Law:** An adversary measuring photons in a uniformly random basis induces a theoretical Quantum Bit Error Rate (QBER) of:
  $$Q_{\text{theory}}(p_{\text{eve}}) = \frac{1}{4}\,p_{\text{eve}}$$
  where $p_{\text{eve}} \in [0, 1]$ is Eve's interception probability.
- **Shor–Preskill Abort Threshold (`11.00%`):** Any session with measured QBER exceeding **11.00%** triggers an automatic `ABORT & ALERT` verdict, siren telemetry, and immediate **OTP Vault** lockdown.
- **Asymptotic Secret Key Rate & Information Leakage:** Computes binary Shannon entropy $h_2(Q) = -Q\log_2 Q - (1-Q)\log_2(1-Q)$, Eve's mutual information bound $h_2(Q)$, and asymptotic secret key capacity:
  $$r = \max\big(0,\, 1 - 2h_2(Q)\big)$$
- **Finite-Key Evasion Bound:** Quantifies the probability that an eavesdropper escapes detection across $k$ disclosed audit bits as:
  $$P_{\text{escape}}(k) = \left(\frac{3}{4}\right)^k$$
- **Hardware Noise vs. Active Attack Separability:** Models realistic QPU decoherence (`2%` depolarizing + `1.5%` readout error, yielding `~2–5%` QBER) to demonstrate clear operational separation from active eavesdropping (`>11%` QBER).

---

## Key Capabilities

### Quantum Protocol & Physics Engine (`Qiskit SDK v2.x`)
- **True Single-Photon BB84 Execution:** Per-qubit state preparation, random $Z/X$ measurement, and ~50% basis sifting on `AerSimulator`.
- **Configurable Adversary & Noise Channels:** Continuous $p_{\text{eve}} \in [0\%, 100\%]$ control combined with toggleable QPU depolarizing and readout noise models.
- **Automated Security Analytics:** Real-time calculation of QBER, sifted key yield, secret key capacity, and finite-key detection confidence.

### Interactive SOC Dashboards (`React + FastAPI` & `Streamlit`)
- **1M1B Evaluation Cover & Evaluator Guide:** Built-in showcase landing page with an interactive **Evaluator Guide** modal containing equations, handbook benchmarks, rubric jump links, and printable PDF report generation.
- **01 · BB84 Channel:** Cockpit-style **QBER Intrusion Radar** with animated breach sirens, 12-photon telemetry inspector (Bloch sphere & Qiskit circuit view), BB84 Time Machine stepper, Baseline A/B comparator, and live SOC audit log.
- **02 · OTP Vault:** Verified XOR One-Time Pad encryption/decryption powered by the sifted BB84 key—locks automatically whenever QBER breaches 11%.
- **03 · Monte Carlo Analytics:** Multi-trial sweeps ($N \in \{256, 512, 1024\}$) plotting Mean QBER $\pm 1\sigma$ confidence bands, empirical alarm detection curves vs. $p_{\text{eve}}$, 20-trial averaged benchmarks, and CSV export.
- **04 · Verification & Physics Lab:** Automated pass/fail security assertions, 2D noise-vs-attack stress matrix, and optical fiber link diagnostics.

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

[![Run CLI & Benchmarks in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Tracer7R4C3R/q-shield-bb84-qkd-soc/blob/main/Q_SHIELD_CLI_Runner.ipynb)
[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/Tracer7R4C3R/q-shield-bb84-qkd-soc)

> **Run in Codespaces Terminal (Bash):** `pip install -r requirements.txt && MPLBACKEND=Agg python main.py`

### BB84 Qiskit Quantum Circuits
![BB84 Qiskit Circuits](outputs/bb84_circuits.png)

### QBER Sweep vs. Eve Rate & 5-Scenario Benchmarks
| QBER vs. Eve Interception Sweep | 5-Scenario Handbook Benchmarks |
| :---: | :---: |
| ![QBER vs Eve Sweep](outputs/qber_vs_eve_sweep.png) | ![Scenario Benchmarks](outputs/scenario_benchmarks.png) |

**Exported CSV Datasets:**
- [`outputs/bb84_averaged_benchmarks.csv`](outputs/bb84_averaged_benchmarks.csv) — Multi-trial averaged Mean QBER $\pm 1\sigma$ & alarm detection rates
- [`outputs/bb84_experiment_logs.csv`](outputs/bb84_experiment_logs.csv) — Detailed `main.py` simulation session logs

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

## Local Setup & Reproducibility

### Prerequisites
- **Python 3.10+**
- **Node.js 18+ & npm** (required only for local React frontend builds)
- **Git**

### 1. Clone Repository & Install Python Dependencies

```bash
git clone [https://github.com/Tracer7R4C3R/q-shield-bb84-qkd-soc.git](https://github.com/Tracer7R4C3R/q-shield-bb84-qkd-soc.git)
cd q-shield-bb84-qkd-soc
```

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

### 2. Option A — Run Streamlit Python SOC (`streamlit_app.py`)

```powershell
# Ensure .venv is active
streamlit run streamlit_app.py
```

### 3. Option B — Run Standalone Python CLI & Monte Carlo Benchmarks

```powershell
# Regenerate Qiskit circuits, sweep curves, and experiment logs in outputs/
python main.py

# Run 30-trial averaged Monte Carlo benchmark (N = 2048 photons/trial)
python table_avg.py
```

### 4. Option C — Run Full-Stack React + FastAPI SOC Locally

Start the backend API and React Vite frontend in separate terminals:

```powershell
# Terminal 1 — FastAPI Qiskit Engine
.\.venv\Scripts\Activate.ps1
uvicorn api_server:app --reload
```

```powershell
# Terminal 2 — React + Vite SOC Frontend
cd web-ui
npm install
npm run dev
```

### React SOC Keyboard Shortcuts
- **`0`** — Return to 1M1B Showcase Cover
- **`1` – `5`** — Instant Handbook Scenario Presets
- **`Ctrl + K`** — Open Command Palette
- **`G`** — Launch Guided 4-Act Viva Presenter
- **`L`** — Toggle Live Telemetry Auto-Pulse
- **`P`** — Toggle Full-Width Demo / Projector Mode
- **`R`** — Re-run Current BB84 Channel

---

## Production Verification & Smoke Tests

```powershell
# 1. Verify live Qiskit backend health
curl.exe -s "[https://q-shield-bb84-qkd-soc.onrender.com/api/health](https://q-shield-bb84-qkd-soc.onrender.com/api/health)"

# 2. Verify CORS preflight for the Vercel production origin
curl.exe -i -X OPTIONS "[https://q-shield-bb84-qkd-soc.onrender.com/api/simulate](https://q-shield-bb84-qkd-soc.onrender.com/api/simulate)" `
  -H "Origin: [https://q-shield-bb84-qkd-soc.vercel.app](https://q-shield-bb84-qkd-soc.vercel.app)" `
  -H "Access-Control-Request-Method: POST" `
  -H "Access-Control-Request-Headers: content-type"
```

---

## Project Structure

```text
q-shield-bb84-qkd-soc/
├── streamlit_app.py                     # Standalone Streamlit Python SOC dashboard
├── Q_SHIELD_CLI_Runner.ipynb            # 1-click Google Colab CLI & benchmark verifier
├── main.py                              # Standalone Python CLI & Matplotlib plot generator
├── bb84_channel.py                      # Qiskit BB84 circuit builder & QPU NoiseModel
├── eavesdropper_sim.py                  # BB84 session runner & intercept-resend simulation
├── sifting_auditor.py                   # Basis sifting & QBER auditing module
├── table_avg.py                         # 30-trial Monte Carlo benchmark & CSV exporter
├── api_server.py                        # FastAPI REST backend serving live Qiskit telemetry
├── requirements.txt                     # Python dependencies (Qiskit, FastAPI, Streamlit)
├── LICENSE                              # MIT License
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
    ├── vercel.json                      # Vercel SPA rewrite configuration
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

## Security Scope & Operational Notes

- **Simulated Quantum Hardware:** All photon preparation, noise models, and measurements run on IBM Qiskit `AerSimulator` rather than physical single-photon detectors or fiber links.
- **Cold-Start Behavior:** Free-tier Render and Streamlit Community Cloud instances sleep after inactivity; initial requests wake the container before serving live data.
- **Public Client Configuration:** `VITE_API_BASE` is intentionally public for browser-side API routing; no private credentials or secret keys are bundled into the frontend.

---

## Author & Academic Credentials

- **Name:** Kotla Sai Siddhardha
- **Enrollment No.:** A86605223037
- **Program:** B.Tech in Computer Science & Engineering
- **University:** Amity University Bengaluru
- **Track:** 1M1B Quantum Computing Internship
- **Live React SOC:** [https://q-shield-bb84-qkd-soc.vercel.app/](https://q-shield-bb84-qkd-soc.vercel.app/)
- **Live Streamlit SOC:** [https://q-shield-bb84-qkd-soc.streamlit.app/](https://q-shield-bb84-qkd-soc.streamlit.app/)
- **GitHub:** [@Tracer7R4C3R](https://github.com/Tracer7R4C3R)
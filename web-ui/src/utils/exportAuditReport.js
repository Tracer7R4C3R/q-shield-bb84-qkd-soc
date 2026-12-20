function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function openPrintableAuditReport({ simData, params, shorPreskill }) {
  if (!simData) return;

  const isSecure = Boolean(simData.is_secure);
  const qber = Number(simData.qber_percent ?? 0).toFixed(2);
  const threshold = Number(simData.threshold_percent ?? 11).toFixed(2);
  const agreement = (Number(simData.final_key_match_rate ?? 0) * 100).toFixed(1);
  const timestamp = new Date().toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "medium",
  });

  const traceRows = (simData.photon_trace || [])
    .map(
      (q) => `
      <tr>
        <td>Q#${escapeHtml(q.id)}</td>
        <td><strong>${escapeHtml(q.state)}</strong></td>
        <td>${escapeHtml(q.alice_bit)} [${escapeHtml(q.alice_basis?.[0] || "Z")}]</td>
        <td>${escapeHtml(q.bob_bit)} [${escapeHtml(q.bob_basis?.[0] || "Z")}]</td>
        <td class="status-${escapeHtml(q.status)}">${escapeHtml(
          String(q.status || "").toUpperCase()
        )}</td>
      </tr>`
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Q-SHIELD BB84 QKD Security Audit Report</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px;
      font-family: Inter, -apple-system, Segoe UI, Roboto, sans-serif;
      background: #0b1120;
      color: #0f172a;
    }
    .sheet {
      max-width: 880px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 16px;
      padding: 32px 36px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
    }
    .topbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 16px;
      margin-bottom: 20px;
    }
    .badge {
      display: inline-block;
      background: #0f172a;
      color: #22d3ee;
      font-family: monospace;
      font-weight: 800;
      padding: 6px 12px;
      border-radius: 8px;
      font-size: 13px;
      letter-spacing: 0.08em;
    }
    .title h1 { margin: 8px 0 2px; font-size: 22px; color: #0f172a; }
    .title p { margin: 0; font-size: 12px; color: #475569; }
    .print-btn {
      background: #0284c7;
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 10px 16px;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
    }
    .meta-grid, .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      margin-bottom: 18px;
    }
    .box {
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 10px 12px;
      background: #f8fafc;
    }
    .box span {
      display: block;
      font-size: 10px;
      font-family: monospace;
      text-transform: uppercase;
      color: #64748b;
    }
    .box strong {
      display: block;
      margin-top: 4px;
      font-size: 13px;
      color: #0f172a;
    }
    .verdict {
      border-radius: 12px;
      padding: 16px 18px;
      margin-bottom: 20px;
      border: 2px solid ${isSecure ? "#10b981" : "#f43f5e"};
      background: ${isSecure ? "#ecfdf5" : "#fff1f2"};
    }
    .verdict h2 {
      margin: 0 0 4px;
      font-size: 17px;
      color: ${isSecure ? "#065f46" : "#9f1239"};
    }
    .verdict p { margin: 0; font-size: 12px; color: #334155; font-family: monospace; }
    h3 {
      margin: 22px 0 10px;
      font-size: 13px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #334155;
      font-family: monospace;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-family: monospace;
      font-size: 12px;
    }
    th, td {
      border: 1px solid #e2e8f0;
      padding: 7px 10px;
      text-align: left;
    }
    th { background: #f1f5f9; color: #334155; }
    .status-match { color: #047857; font-weight: 700; }
    .status-error { color: #be123c; font-weight: 700; }
    .status-dropped { color: #64748b; }
    .footer {
      margin-top: 24px;
      padding-top: 12px;
      border-top: 1px solid #e2e8f0;
      font-size: 11px;
      color: #64748b;
      display: flex;
      justify-content: space-between;
      font-family: monospace;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .sheet { box-shadow: none; padding: 12px; }
      .print-btn { display: none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="topbar">
      <div class="title">
        <span class="badge">1M1B • QUANTUM COMPUTING INTERNSHIP PROJECT</span>
        <h1>Q-SHIELD // BB84 QKD Security Audit Report</h1>
        <p>Generated on ${escapeHtml(timestamp)} • Qiskit SDK v2.x Simulation Engine</p>
      </div>
      <button class="print-btn" onclick="window.print()">Print / Save PDF</button>
    </div>

    <div class="meta-grid">
      <div class="box"><span>Intern Name</span><strong>Kotla Sai Siddhardha</strong></div>
      <div class="box"><span>Enrollment No.</span><strong>A86605223037</strong></div>
      <div class="box"><span>Branch</span><strong>B.Tech CSE</strong></div>
      <div class="box"><span>University</span><strong>Amity University Bengaluru</strong></div>
    </div>

    <div class="verdict">
      <h2>Verdict: ${escapeHtml(simData.action)}</h2>
      <p>Measured QBER: ${escapeHtml(qber)}% vs. Shor-Preskill Limit (${escapeHtml(
        threshold
      )}%) • Detection Confidence: ${escapeHtml(
        simData.p_detect_percent
      )}% • Capacity: ${escapeHtml(shorPreskill?.capacityPct ?? "0.0")}%</p>
    </div>

    <h3>Channel Parameters &amp; Key Telemetry</h3>
    <div class="kpi-grid">
      <div class="box"><span>Raw Photons (N)</span><strong>${escapeHtml(
        params.nQubits
      )} (Seed ${escapeHtml(params.seed)})</strong></div>
      <div class="box"><span>Eve Tap / Noise</span><strong>${escapeHtml(
        params.pEvePct
      )}% Eve • ${params.useNoise ? "Noisy QPU" : "Ideal"}</strong></div>
      <div class="box"><span>Sifted / Checked</span><strong>${escapeHtml(
        simData.sifted_length
      )}b / ${escapeHtml(simData.sample_size)}b (${escapeHtml(
        simData.sample_mismatches
      )} err)</strong></div>
      <div class="box"><span>Final Secret Key</span><strong>${escapeHtml(
        simData.final_key_length
      )}b (${escapeHtml(agreement)}% match)</strong></div>
    </div>

    <h3>First 12-Photon Quantum Stream Trace</h3>
    <table>
      <thead>
        <tr>
          <th>Photon</th>
          <th>Prepared State</th>
          <th>Alice Bit [Basis]</th>
          <th>Bob Bit [Basis]</th>
          <th>Sifting Outcome</th>
        </tr>
      </thead>
      <tbody>${traceRows}</tbody>
    </table>

    <div class="footer">
      <span>Q-SHIELD BB84 QKD SOC • 1M1B Internship Submission</span>
      <span>Verified against Shor-Preskill 11.00% Threshold</span>
    </div>
  </div>
</body>
</html>`;

  const win = window.open("", "_blank", "width=980,height=820");
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
}
import type {
  ColdCrankInput,
  ColdCrankResult,
  PinoutSheetResult,
} from './coldCrankPinoutMath';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Generates a standalone, print-ready HTML/PDF Shop Sheet for the
 * Cold-Crank Thermal Cable Spec & Motorsport Ignition/Sensor Pinout Sheet.
 */
export function buildColdCrankPinoutHtml(
  input: ColdCrankInput,
  thermal: ColdCrankResult,
  pinout: PinoutSheetResult,
  carName?: string
): string {
  const archTitle =
    input.connectorArchitecture === 'mixed-superseal-oem'
      ? 'Mixed TE AMP Superseal 1.5 + OEM Sensor Connectors'
      : input.connectorArchitecture === 'deutsch-plus-oem-engine'
        ? 'Deutsch Chassis + OEM Engine-Side Sensors'
        : 'Full Deutsch Motorsport (DTM / DT / DTP / AS)';

  const pinRowsHtml = pinout.rows
    .map(
      (r) => `
      <tr>
        <td><strong>${escapeHtml(r.deviceName)}</strong><br/><span class="muted">${escapeHtml(r.signalType)}</span></td>
        <td class="mono">${escapeHtml(r.ecuPinRef)}</td>
        <td>${escapeHtml(r.pinList)}</td>
        <td class="mono">${r.wireAreaMm2.toFixed(2)} mm² (${escapeHtml(r.wireAwg)})<br/><span class="muted">${escapeHtml(r.wireColorIso)}</span></td>
        <td><strong>${escapeHtml(r.activeConnector)}</strong><br/><span class="muted">${escapeHtml(r.activeCrimpToolAndContact)}</span></td>
        <td class="mono">${r.cutLengthMm} mm<br/><span class="muted">(${r.boardXMm}, ${r.boardYMm})</span></td>
      </tr>`
    )
    .join('');

  const bomRowsHtml = pinout.bom
    .map(
      (b) => `
      <tr>
        <td><strong>${escapeHtml(b.connectorName)}</strong></td>
        <td>${escapeHtml(b.family)}</td>
        <td>${escapeHtml(b.crimpSpec)}</td>
        <td class="mono">${b.quantity}</td>
        <td class="mono">${b.totalPins}</td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>FormMetal · Cold-Crank Cable & Motorsport Pinout Sheet</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 20px; font-size: 11px; }
    h1 { font-size: 17px; margin: 0 0 4px 0; }
    h2 { font-size: 13px; margin: 16px 0 6px 0; border-bottom: 1.5px solid #0f172a; padding-bottom: 3px; text-transform: uppercase; letter-spacing: 0.04em; }
    .meta { color: #475569; font-size: 10.5px; margin-bottom: 12px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
    .card { border: 1px solid #cbd5e1; border-radius: 5px; padding: 8px; background: #f8fafc; }
    .card .lbl { font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .card .val { font-size: 14px; font-weight: 700; margin-top: 2px; font-family: ui-monospace, monospace; }
    .card .sub { font-size: 9.5px; color: #475569; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; }
    th, td { border: 1px solid #cbd5e1; padding: 5px 6px; text-align: left; vertical-align: top; }
    th { background: #0f172a; color: #fff; font-size: 9.5px; text-transform: uppercase; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .muted { color: #64748b; font-size: 9.5px; }
    .pass { color: #047857; font-weight: 700; }
    .fail { color: #b91c1c; font-weight: 700; }
    @media print { body { margin: 8mm; } }
  </style>
</head>
<body>
  <h1>FORMMETAL · COLD-CRANK THERMAL &amp; MOTORSPORT PINOUT SHEET</h1>
  <div class="meta">
    Vehicle: <strong>${escapeHtml(carName || 'Workshop Build')}</strong> &nbsp;|&nbsp;
    Architecture: <strong>${escapeHtml(archTitle)}</strong> &nbsp;|&nbsp;
    Date: ${new Date().toISOString().slice(0, 10)} &nbsp;|&nbsp;
    Standards: IEC 60228 · ISO 6722-1 · SAE J537 · SAE J541 · ISO 11898-2
  </div>

  <div class="grid">
    <div class="card">
      <div class="lbl">Starter Terminal @ ${input.coldCrankAmbientTempC} °C</div>
      <div class="val">${thermal.starterTerminalVoltageV.toFixed(2)} V</div>
      <div class="sub">Cable ΔV: ${thermal.starterVoltageDropV.toFixed(2)} V (${thermal.starterDropPass ? 'PASS' : 'FAIL'})</div>
    </div>
    <div class="card">
      <div class="lbl">Adiabatic Rise (${input.crankDurationS} s / ${input.faultDurationS} s)</div>
      <div class="val">+${thermal.adiabaticTempRise10sK.toFixed(1)} K / +${thermal.adiabaticTempRiseFaultK.toFixed(1)} K</div>
      <div class="sub">Peak: ${thermal.conductorFinalTempNominalC.toFixed(1)} °C (Limit ${thermal.insulationMaxTempC} °C)</div>
    </div>
    <div class="card">
      <div class="lbl">Recommended Power Cables</div>
      <div class="val">${thermal.recommendedStarterCableMm2} mm² / ${thermal.recommendedAlternatorCableMm2} mm²</div>
      <div class="sub">Starter (${thermal.recommendedStarterCableAwg}) · Alt (${thermal.recommendedAlternatorCableAwg}, ${thermal.recommendedAltFuseA} A MIDI/MEGA)</div>
    </div>
    <div class="card">
      <div class="lbl">Loom Trunk &amp; Wire Total</div>
      <div class="val">${pinout.totalWireLengthM} m · ${pinout.totalLoomMassKg} kg</div>
      <div class="sub">Ø${pinout.trunkBundleDiaMm} mm · R_bend ≥ ${pinout.trunkMinBendRadiusMm} mm · ${escapeHtml(pinout.recommendedDr25Sleeve)}</div>
    </div>
  </div>

  <h2>1. Ignition, Sensor &amp; Chassis Pinout Schedule (+12% Service-Loop Cut Lengths)</h2>
  <table>
    <thead>
      <tr>
        <th>Device / Subsystem</th>
        <th>ECU / PDM Ref</th>
        <th>Pinout Assignment</th>
        <th>Conductor &amp; Colour</th>
        <th>Connector &amp; Crimp Tooling</th>
        <th>Cut Len / Nail (X,Y)</th>
      </tr>
    </thead>
    <tbody>${pinRowsHtml}</tbody>
  </table>

  <h2>2. Connector &amp; Terminal Bill of Materials (${escapeHtml(archTitle)})</h2>
  <table>
    <thead>
      <tr>
        <th>Connector Housing</th>
        <th>Family</th>
        <th>Contact, Seal &amp; Crimp Tool</th>
        <th>Qty</th>
        <th>Total Pins</th>
      </tr>
    </thead>
    <tbody>${bomRowsHtml}</tbody>
  </table>
</body>
</html>`;
}

export function exportColdCrankPinoutHTML(
  input: ColdCrankInput,
  thermal: ColdCrankResult,
  pinout: PinoutSheetResult,
  carName?: string
): void {
  const html = buildColdCrankPinoutHtml(input, thermal, pinout, carName);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  downloadBlob(blob, `formmet-pinout-coldcrank-${input.connectorArchitecture}.html`);
}

export function exportPinoutLabelsCSV(
  input: ColdCrankInput,
  pinout: PinoutSheetResult
): void {
  const headers = [
    'Subsystem',
    'Device',
    'ECU/PDM Ref',
    'Pinout',
    'Wire mm2',
    'AWG',
    'Colour',
    'Shielding',
    'Connector Family',
    'Connector Housing',
    'Crimp Contact & Tool',
    'Cut Length (mm)',
    'Board Nail X (mm)',
    'Board Nail Y (mm)',
    'Notes',
  ];
  const rows = pinout.rows.map((r) => [
    r.subsystem,
    `"${r.deviceName.replace(/"/g, '""')}"`,
    `"${r.ecuPinRef.replace(/"/g, '""')}"`,
    `"${r.pinList.replace(/"/g, '""')}"`,
    r.wireAreaMm2.toFixed(2),
    r.wireAwg,
    `"${r.wireColorIso.replace(/"/g, '""')}"`,
    `"${r.shieldSpec.replace(/"/g, '""')}"`,
    r.connectorFamilyTag,
    `"${r.activeConnector.replace(/"/g, '""')}"`,
    `"${r.activeCrimpToolAndContact.replace(/"/g, '""')}"`,
    r.cutLengthMm,
    r.boardXMm,
    r.boardYMm,
    `"${r.notes.replace(/"/g, '""')}"`,
  ]);
  const csv = [
    `# FormMetal Motorsport Ignition & Sensor Pinout Label Sheet (${input.connectorArchitecture})`,
    headers.join(','),
    ...rows.map((r) => r.join(',')),
  ].join('\n');
  downloadBlob(
    new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    `formmet-pinout-labels-${input.connectorArchitecture}.csv`
  );
}

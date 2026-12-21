import React, { useMemo, useState } from 'react';
import { AlertTriangle, Cog, Link2, RotateCcw } from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  calculateChainDrive,
  calculateDividingHead,
  ChainDriveInput,
  createDefaultChainDriveInput,
  createDefaultDividingHeadInput,
  DividingHeadInput,
  INDEX_PLATE_SETS,
  IndexPlateSetId,
  ROLLER_CHAIN_STANDARDS,
} from '../utils/chainIndexingMath';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface ChainIndexingPanelProps {
  unit: UnitSystem;
}

export const ChainIndexingPanel: React.FC<ChainIndexingPanelProps> = ({ unit }) => {
  const [subTool, setSubTool] = useState<'dividing-head' | 'roller-chain'>('dividing-head');
  const [dhInput, setDhInput] = useState<DividingHeadInput>(createDefaultDividingHeadInput);
  const [chainInput, setChainInput] = useState<ChainDriveInput>(createDefaultChainDriveInput);

  const dhRes = useMemo(() => calculateDividingHead(dhInput, unit), [dhInput, unit]);
  const chRes = useMemo(() => calculateChainDrive(chainInput, unit), [chainInput, unit]);

  const toDisp = (mm: number) =>
    unit === 'in' ? Number((mm / 25.4).toFixed(3)) : Number(mm.toFixed(1));
  const fromDisp = (v: number) => (unit === 'in' ? v * 25.4 : v);
  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  return (
    <div className="space-y-5">
      {/* Tool Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg p-3">
        <div className="inline-flex items-center bg-slate-100 p-1 rounded-md border border-slate-200 gap-1">
          <button
            type="button"
            onClick={() => setSubTool('dividing-head')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
              subTool === 'dividing-head'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Cog className="w-3.5 h-3.5" />
            Dividing Head &amp; Rotary Table Indexing
          </button>
          <button
            type="button"
            onClick={() => setSubTool('roller-chain')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
              subTool === 'roller-chain'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            Roller-Chain Center Distance Solver
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setDhInput(createDefaultDividingHeadInput());
            setChainInput(createDefaultChainDriveInput());
          }}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      {subTool === 'dividing-head' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-lg p-4 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">Dividing Head Setup</h3>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Worm Gear Ratio (Crank Turns / Rev)
              </label>
              <select
                value={dhInput.headRatio}
                onChange={(e) =>
                  setDhInput({
                    ...dhInput,
                    headRatio: Number(e.target.value) as DividingHeadInput['headRatio'],
                  })
                }
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md"
              >
                <option value={40}>40:1 (Standard Brown &amp; Sharpe / BS-0/1/2)</option>
                <option value={36}>36:1 (10° per crank turn)</option>
                <option value={60}>60:1 (6° per crank turn)</option>
                <option value={72}>72:1 (5° per crank turn)</option>
                <option value={90}>90:1 (4° Vertex HV-6/HV-8 Rotary Table)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Required Divisions N (Holes / Teeth)
              </label>
              <input
                type="number"
                min={1}
                max={400}
                step={1}
                value={dhInput.divisionsN}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (!Number.isNaN(v) && v >= 1) setDhInput({ ...dhInput, divisionsN: v });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {[5, 7, 11, 13, 17, 23, 36, 53].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setDhInput({ ...dhInput, divisionsN: n })}
                    className="px-2 py-0.5 text-[10.5px] font-mono bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Index Plate Kit
              </label>
              <select
                value={dhInput.plateSetId}
                onChange={(e) =>
                  setDhInput({ ...dhInput, plateSetId: e.target.value as IndexPlateSetId })
                }
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md"
              >
                {INDEX_PLATE_SETS.map((ps) => (
                  <option key={ps.id} value={ps.id}>
                    {ps.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Workpiece PCD / Gear PD ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.1' : '1'}
                min={unit === 'in' ? 0.25 : 5}
                value={toDisp(dhInput.workpiecePcdMm)}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v > 0)
                    setDhInput({ ...dhInput, workpiecePcdMm: fromDisp(v) });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
          </aside>

          <div className="lg:col-span-8 xl:col-span-9 space-y-5">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Crank Indexing Solution</div>
                <div className="text-xl font-mono font-bold tabular-nums text-blue-700 mt-1">
                  {dhRes.exactMatches.length > 0
                    ? `${dhRes.exactMatches[0].wholeTurns}T + ${dhRes.exactMatches[0].sectorHoles}/${dhRes.exactMatches[0].holeCircle}`
                    : 'Differential Req.'}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Reduced: {dhRes.wholeTurnsExact} + {dhRes.reducedNum}/{dhRes.reducedDen}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Degree Increment</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {dhRes.degPerDivision.toFixed(3)}°
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {dhRes.degPerCrankTurn.toFixed(2)}° per crank rev
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Workpiece Chord Step</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {fmtL(dhRes.chordStepMm)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Arc step: {fmtL(dhRes.arcStepMm)}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Matching Plate Circles</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-emerald-700 mt-1">
                  {dhRes.exactMatches.length} exact
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {dhRes.requiresDifferential ? 'Check nearest approx below' : 'Zero angular error'}
                </div>
              </div>
            </div>

            {dhRes.requiresDifferential && dhRes.bestNearestApprox && (
              <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong>{dhInput.divisionsN} divisions</strong> cannot be indexed exactly on standard simple plates at {dhInput.headRatio}:1 (needs gear train differential indexing).{' '}
                  <strong>Nearest simple approximation:</strong> {dhRes.bestNearestApprox.wholeTurns} whole turns +{' '}
                  <strong>
                    {dhRes.bestNearestApprox.sectorHoles} holes on {dhRes.bestNearestApprox.holeCircle}-hole circle ({dhRes.bestNearestApprox.plateName})
                  </strong>
                  {' — '}cumulative error around full 360° circle is{' '}
                  <strong>{dhRes.bestNearestApprox.cumulativeErrorArcMin}&apos;</strong> (
                  <strong>{fmtL(dhRes.bestNearestApprox.tangentialErrorAtPcdMm, 3)}</strong> at PCD).
                </div>
              </div>
            )}

            {dhRes.exactMatches.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-900">
                  Exact Simple Indexing Plate Solutions
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-600">
                        <th className="py-2 px-3">Plate</th>
                        <th className="py-2 px-3">Hole Circle</th>
                        <th className="py-2 px-3">Whole Crank Turns</th>
                        <th className="py-2 px-3">+ Sector Holes</th>
                        <th className="py-2 px-3">Error</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                      {dhRes.exactMatches.map((m) => (
                        <tr key={`${m.plateName}-${m.holeCircle}`}>
                          <td className="py-2 px-3 font-sans font-medium text-slate-900">{m.plateName}</td>
                          <td className="py-2 px-3 font-bold text-blue-700">{m.holeCircle}-hole</td>
                          <td className="py-2 px-3">{m.wholeTurns} rev</td>
                          <td className="py-2 px-3 font-semibold text-emerald-700">
                            +{m.sectorHoles} holes
                          </td>
                          <td className="py-2 px-3 text-slate-500">0.000&apos; exact</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <EquationsVerifierDrawer
              title="Verified Dividing Head Indexing Equations"
              subtitle="Exact GCD rational crank reduction & regular polygon chord step"
              equations={dhRes.equations}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-lg p-4 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">Roller Chain Drive Setup</h3>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                ANSI / ISO Chain Standard
              </label>
              <select
                value={chainInput.chainId}
                onChange={(e) => setChainInput({ ...chainInput, chainId: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md"
              >
                {ROLLER_CHAIN_STANDARDS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Driver Sprocket N₁
                </label>
                <input
                  type="number"
                  min={8}
                  max={120}
                  value={chainInput.driverTeethN1}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (!Number.isNaN(v) && v >= 8)
                      setChainInput({ ...chainInput, driverTeethN1: v });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Driven Sprocket N₂
                </label>
                <input
                  type="number"
                  min={8}
                  max={120}
                  value={chainInput.drivenTeethN2}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (!Number.isNaN(v) && v >= 8)
                      setChainInput({ ...chainInput, drivenTeethN2: v });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Target Shaft Center Distance ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.1' : '1'}
                min={unit === 'in' ? 1 : 25}
                value={toDisp(chainInput.desiredCenterDistMm)}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v) && v > 0)
                    setChainInput({ ...chainInput, desiredCenterDistMm: fromDisp(v) });
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={chainInput.allowHalfLink}
                onChange={(e) =>
                  setChainInput({ ...chainInput, allowHalfLink: e.target.checked })
                }
                className="rounded border-slate-300 text-blue-600"
              />
              Allow odd pitch count (cranked half-link)
            </label>
          </aside>

          <div className="lg:col-span-8 xl:col-span-9 space-y-5">
            {chRes.warnings.length > 0 && (
              <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <ul className="list-disc pl-4 space-y-0.5">
                  {chRes.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Exact Center Distance</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-blue-700 mt-1">
                  {fmtL(chRes.recommendedCandidate.exactCenterDistMm, 2)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {chRes.recommendedCandidate.pitchesLp} pitches ({fmtL(chRes.recommendedCandidate.totalChainLengthMm, 1)})
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Drive Ratio</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-slate-900 mt-1">
                  {chRes.driveRatio.toFixed(2)} : 1
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {chainInput.driverTeethN1}T → {chainInput.drivenTeethN2}T
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Pitch Diameters</div>
                <div className="text-lg font-mono font-bold tabular-nums text-slate-900 mt-1.5">
                  Ø{fmtL(chRes.pitchDia1Mm, 1)} / Ø{fmtL(chRes.pitchDia2Mm, 1)}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  Min clearance: {fmtL(chRes.minAllowedCenterDistMm, 1)}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] text-slate-500">Small Sprocket Wrap</div>
                <div className="text-2xl font-mono font-bold tabular-nums text-emerald-700 mt-1">
                  {chRes.recommendedCandidate.wrapAngleSmallDeg.toFixed(1)}°
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {chRes.recommendedCandidate.teethInMeshSmall} teeth engaged
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-900">
                Exact Integer Chain-Length Center Distance Table (Zero Half-Links on Even Counts)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-600">
                      <th className="py-2 px-3">Pitches (Links)</th>
                      <th className="py-2 px-3">Joining Type</th>
                      <th className="py-2 px-3">Exact Shaft Center C</th>
                      <th className="py-2 px-3">Offset vs Target</th>
                      <th className="py-2 px-3">Total Chain Length</th>
                      <th className="py-2 px-3">Wrap Angle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {chRes.candidates.map((cand) => {
                      const isBest = cand.pitchesLp === chRes.recommendedCandidate.pitchesLp;
                      return (
                        <tr key={cand.pitchesLp} className={isBest ? 'bg-blue-50' : ''}>
                          <td className="py-2 px-3 font-bold text-slate-900">
                            {cand.pitchesLp} pitches
                          </td>
                          <td className="py-2 px-3 font-sans">
                            {cand.isEven ? 'Standard Master Link' : 'Requires Half-Link'}
                          </td>
                          <td className="py-2 px-3 font-bold text-blue-700">
                            {fmtL(cand.exactCenterDistMm, 2)}
                          </td>
                          <td className="py-2 px-3">
                            {cand.deltaFromDesiredMm >= 0 ? '+' : ''}
                            {fmtL(cand.deltaFromDesiredMm, 2)}
                          </td>
                          <td className="py-2 px-3">{fmtL(cand.totalChainLengthMm, 1)}</td>
                          <td className="py-2 px-3">{cand.wrapAngleSmallDeg.toFixed(1)}°</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <EquationsVerifierDrawer
              title="Verified Roller-Chain & Sprocket Equations"
              subtitle="ANSI B29.1 / ISO 606 exact polygon pitch diameters & quadratic center distance"
              equations={chRes.equations}
            />
          </div>
        </div>
      )}
    </div>
  );
};

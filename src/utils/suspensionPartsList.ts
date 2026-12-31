import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MATERIAL_DATABASE } from '../data/materials';
import {
  CageAssemblyInput,
  CageAssemblyResult,
  UnitSystem,
} from '../types/engineering';
import {
  computeEscortIrsGeometry,
  RETROPOWER_IRS_VERIFIED_FACTS,
} from './escortIrsMath';
import { getEscortWheelTrackSpec } from './vehicleWireframes';

export type SuspensionPartCategory =
  | 'links-arms-brackets'
  | 'joints-bushes-bearings'
  | 'dampers-springs-arb'
  | 'brakes-hubs'
  | 'fasteners';

export interface SuspensionHardwareItem {
  partCode: string;
  category: SuspensionPartCategory;
  subAssembly: string;
  partName: string;
  specification: string;
  qty: number;
  unitLabel: string;
  isFastener: boolean;
}

export interface SuspensionPartsListSummary {
  projectName: string;
  configSummary: string;
  unit: UnitSystem;
  items: SuspensionHardwareItem[];
  totalLineItems: number;
  totalPieceCount: number;
  totalFastenerCount: number;
  tubularLinkCount: number;
}

export const CATEGORY_TITLES: Record<SuspensionPartCategory, string> = {
  'links-arms-brackets':
    '1. Tubular Links, Structural Arms & Fabricated Brackets',
  'joints-bushes-bearings':
    '2. Spherical Rose Joints, Bushes, Bearings, Seals & Spacers',
  'dampers-springs-arb':
    '3. Dampers, Coil Springs, Anti-Roll Bar & Knuckles',
  'brakes-hubs':
    '4. Wheel Hubs, Brake Discs, Calipers & Mounts',
  fasteners:
    '5. Fasteners Schedule (Bolts, Studs, Nyloc Nuts, Jam Nuts & Washers)',
};

function fmtLen(valInActiveUnit: number, unit: UnitSystem): string {
  return unit === 'in'
    ? `${valInActiveUnit.toFixed(2)} in`
    : `${valInActiveUnit.toFixed(1)} mm`;
}

function fmtMmInUnit(valMm: number, unit: UnitSystem, decimalsMetric = 1): string {
  if (unit === 'in') {
    return `${(valMm / 25.4).toFixed(2)} in`;
  }
  return `${valMm.toFixed(decimalsMetric)} mm`;
}

function getConfigSummary(input: CageAssemblyInput): string {
  if (input.templateId === 'escort-gr4') {
    const rearSpring = input.escortRearSpring ?? 'coilover-4link';
    const springLabel =
      rearSpring === 'chapman-irs'
        ? 'Chapman-Strut IRS (Retropower-Spec)'
        : rearSpring === 'slipper-leaf'
          ? 'Rally Slipper Leaf'
          : rearSpring === 'standard-leaf'
            ? 'Standard Multi-Leaf'
            : 'Gr.4 4-Link Coilover';
    const rearLabel =
      rearSpring === 'chapman-irs'
        ? 'Independent Rear (No Panhard/Watts)'
        : input.escortRearLinkage === 'leaf-only' && rearSpring !== 'coilover-4link'
          ? 'Leaf-Located Only'
          : input.escortRearLinkage === '6-link-watts'
            ? '6-Link Watts Linkage'
            : '5-Link Panhard Rod';
    const frontLabel =
      input.escortFrontLocate === 'double-width-arb'
        ? 'Fwd Double-Width Anti-Dive ARB'
        : 'Compression Struts';
    return `Ford Escort Mk1/Mk2 Group 4 · ${springLabel} · ${rearLabel} · ${frontLabel}`;
  }
  if (input.templateId === 'locost-chassis' || input.templateId === 'haynes-roadster') {
    const base =
      input.templateId === 'haynes-roadster' ? 'Haynes Roadster' : 'Locost 7';
    const rear =
      input.kitSpec?.rearAxleType === 'live-axle'
        ? 'Live Axle (4-Link + Panhard)'
        : 'Sierra / MX-5 IRS Wishbone';
    return `${base} Spaceframe · ${rear}`;
  }
  if (input.templateId === 'peugeot-205-pts') {
    return 'Peugeot 205 GTI PTS Group A (FIA A-5213)';
  }
  if (input.templateId === 'spec-miata') {
    return 'Spec Miata NA/NB (SCCA GCR §9.4)';
  }
  if (input.templateId === 'rs200-spaceframe') {
    return 'RS200-Inspired Mid-Engine Spaceframe (Path 1 · Transverse FWD Donor Mid-Rear RWD)';
  }
  return `Chassis & Rollcage Template (${input.templateId.toUpperCase()})`;
}

function isSuspensionPanel(id: string, name: string): boolean {
  const hay = `${id} ${name}`.toLowerCase();
  return (
    hay.includes('link') ||
    hay.includes('axle') ||
    hay.includes('watts') ||
    hay.includes('panhard') ||
    hay.includes('shock') ||
    hay.includes('turret') ||
    hay.includes('damper') ||
    hay.includes('clevis') ||
    hay.includes('leaf') ||
    hay.includes('slipper') ||
    hay.includes('tramp') ||
    hay.includes('shackle') ||
    hay.includes('ubolt') ||
    hay.includes('hanger') ||
    hay.includes('wcxm') ||
    hay.includes('arb') ||
    hay.includes('compression') ||
    hay.includes('strut') ||
    hay.includes('wishbone') ||
    hay.includes('subframe') ||
    hay.includes('sump')
  );
}

export function buildSuspensionPartsList(
  input: CageAssemblyInput,
  result: CageAssemblyResult,
  unit: UnitSystem
): SuspensionPartsListSummary {
  const items: SuspensionHardwareItem[] = [];
  const push = (item: SuspensionHardwareItem) => items.push(item);

  // 1. Dynamically pull all tubular suspension members from live computed result
  const suspMembers = result.members.filter(
    (m) => m.spec.role === 'suspension'
  );
  suspMembers.forEach((m, idx) => {
    const matName =
      MATERIAL_DATABASE.find((mat) => mat.id === m.spec.materialId)?.grade ??
      m.spec.materialId;
    push({
      partCode: `TUB-${m.spec.code || String(idx + 1).padStart(2, '0')}`,
      category: 'links-arms-brackets',
      subAssembly: 'Tubular Suspension Links',
      partName: m.spec.name,
      specification: `OD ${fmtLen(m.spec.outerDiameter, unit)} × Wall ${fmtLen(m.spec.wallThickness, unit)} (${matName}) · Cut Len ${fmtLen(m.cutLength, unit)}`,
      qty: 1,
      unitLabel: 'ea',
      isFastener: false,
    });
  });

  // 2. Dynamically pull suspension-related fabricated brackets/plates
  const suspPanels = (result.fabricatedPanels ?? []).filter((p) =>
    isSuspensionPanel(p.id, p.name)
  );
  suspPanels.forEach((p, idx) => {
    const qtyMatch = p.name.match(/\((\d+)×|\(Set of (\d+)|\(Pair/i);
    let qty = 1;
    let cleanUnit = 'ea';
    if (qtyMatch) {
      if (qtyMatch[1]) qty = Number(qtyMatch[1]);
      else if (qtyMatch[2]) qty = Number(qtyMatch[2]);
      else {
        qty = 2;
      }
      cleanUnit = 'pcs';
    }
    const matName =
      MATERIAL_DATABASE.find((mat) => mat.id === p.materialId)?.grade ??
      p.materialId;
    push({
      partCode: `FAB-${String(idx + 1).padStart(2, '0')}`,
      category: 'links-arms-brackets',
      subAssembly: 'Fabricated Brackets & Towers',
      partName: p.name,
      specification: `${fmtMmInUnit(p.thicknessMm, unit)} ${matName} · Blank ${fmtMmInUnit(p.flatLengthMm, unit, 0)} × ${fmtMmInUnit(p.widthMm, unit, 0)} (${p.bendsCount} bends)`,
      qty,
      unitLabel: cleanUnit,
      isFastener: false,
    });
  });

  if (input.templateId === 'escort-gr4') {
    const rearSpring = input.escortRearSpring ?? 'coilover-4link';
    const isIrs = rearSpring === 'chapman-irs';
    const rearLinkage = isIrs
      ? 'leaf-only'
      : rearSpring === 'coilover-4link' && input.escortRearLinkage === 'leaf-only'
        ? '5-link-panhard'
        : input.escortRearLinkage ?? '5-link-panhard';
    const isWatts = !isIrs && rearLinkage === '6-link-watts';
    const isPanhard = !isIrs && rearLinkage === '5-link-panhard';
    const isArb = input.escortFrontLocate === 'double-width-arb';

    if (rearSpring === 'coilover-4link') {
      // --- Rear 4-Link Weld Bungs, Rose Joints & Fasteners (Upgraded 1/2" UNF Chrome-Moly + 1-1/8" Lower Tubes) ---
      push({
        partCode: '4LK-BG-01',
        category: 'links-arms-brackets',
        subAssembly: 'Rear 4-Link (Upper 1" Arms)',
        partName: 'TIG Weld-In Tube Adaptors — 1" × 10 SWG (0.744" ID) to 1/2"-20 UNF',
        specification: '4130 Chrome-Moly (2× RH, 2× LH) for L1 / L3 upper radius arms',
        qty: 4,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: '4LK-BG-02',
        category: 'links-arms-brackets',
        subAssembly: 'Rear 4-Link (Lower 1-1/8" HD Arms)',
        partName: 'TIG Weld-In Tube Adaptors — 1-1/8" × 10 SWG (0.870" ID) to 1/2"-20 UNF',
        specification: '4130 Chrome-Moly HD stepped bung (2× RH, 2× LH) for L2 / L4 lower arms',
        qty: 4,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: '4LK-RJ-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Rear 4-Link Rod Ends',
        partName: 'Heavy-Duty Chrome-Moly Rose Joint (1/2" Bore × 1/2"-20 UNF Male, RH)',
        specification: 'PTFE-lined Motorsport XMR/XM-8 series (radial load >72 kN)',
        qty: 4,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: '4LK-RJ-02',
        category: 'joints-bushes-bearings',
        subAssembly: 'Rear 4-Link Rod Ends',
        partName: 'Heavy-Duty Chrome-Moly Rose Joint (1/2" Bore × 1/2"-20 UNF Male, LH)',
        specification: 'PTFE-lined Motorsport XML-8 series (left-hand turnbuckle adjust)',
        qty: 4,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: '4LK-SP-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Rear 4-Link Rod Ends',
        partName: 'High-Misalignment Billet Spacers (1/2" ID)',
        specification: 'CNC 7075-T6 / stainless (8× for 46 mm axle jaw, 8× for 50 mm box jaw)',
        qty: 16,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: '4LK-SL-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Rear 4-Link Rod Ends',
        partName: 'Nitrile Rod-End Dust Seals (1/2" Bore)',
        specification: 'Vulcanized steel-ring elastomer seals (2× per Rose joint)',
        qty: 16,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'FST-4LK-01',
        category: 'fasteners',
        subAssembly: 'Rear 4-Link Hardware',
        partName: '1/2"-20 UNF × 3.0" Hex Head Clevis Bolts',
        specification: 'SAE Grade 8 / AN8 alloy steel, yellow zinc, unthreaded shank grip',
        qty: 8,
        unitLabel: 'pcs',
        isFastener: true,
      });
      push({
        partCode: 'FST-4LK-02',
        category: 'fasteners',
        subAssembly: 'Rear 4-Link Hardware',
        partName: '1/2"-20 UNF Nyloc Lock Nuts',
        specification: 'SAE Grade 8 / AN365 high-tensile nylon-insert lock nut',
        qty: 8,
        unitLabel: 'pcs',
        isFastener: true,
      });
      push({
        partCode: 'FST-4LK-03',
        category: 'fasteners',
        subAssembly: 'Rear 4-Link Hardware',
        partName: '1/2" Hardened Flat Washers (AN960-816)',
        specification: 'Hardened structural washer (2× per clevis bolt)',
        qty: 16,
        unitLabel: 'pcs',
        isFastener: true,
      });
      push({
        partCode: 'FST-4LK-04',
        category: 'fasteners',
        subAssembly: 'Rear 4-Link Hardware',
        partName: '1/2"-20 UNF Half Jam Nuts (RH & LH)',
        specification: '4× Right-Hand + 4× Left-Hand thin lock nuts for rod-end shanks',
        qty: 8,
        unitLabel: 'pcs',
        isFastener: true,
      });
    } else if (rearSpring === 'slipper-leaf') {
      // --- Rally Competition Slipper Leaf Springs & Anti-Tramp Bars ---
      push({
        partCode: 'SLP-LF-01',
        category: 'dampers-springs-arb',
        subAssembly: 'Rally Slipper Leaf Springs',
        partName: 'Group 4 2-Leaf Parabolic Competition Slipper Spring Packs (60 mm Wide)',
        specification: 'EN45 tempered spring steel, reverse front eye + flat upturned rear slipper tail (160–200 lb/in rally rate)',
        qty: 2,
        unitLabel: 'ea',
        isFastener: false,
      });
      push({
        partCode: 'SLP-RL-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Rear Slipper Roller Boxes',
        partName: 'Phosphor-Bronze / Delrin Slipper Cross-Rollers & Hardened Pins',
        specification: '4× Ø22 mm bronze load/keeper rollers (2/box) + 4× EN24T stepped cross-pins',
        qty: 8,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'SLP-BU-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Rally Slipper Leaf Springs',
        partName: 'Shore 90A Polyurethane Front Spring-Eye Bushes & Steel Crush Tubes',
        specification: '2× split rally PU bushes + 2× 60 mm hardened crush tubes (1/2" bore)',
        qty: 4,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'TRP-RJ-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Anti-Tramp Bars (TR1 / TR2)',
        partName: 'Anti-Tramp Bar 1/2" UNF Chrome-Moly Rose Joints & Weld Bungs',
        specification: '2× RH + 2× LH PTFE Rose joints, 4× 1"×12ga TIG weld bungs, 4× jam nuts & 8× spacers',
        qty: 16,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'FST-SLP-01',
        category: 'fasteners',
        subAssembly: 'Slipper Leaf & Anti-Tramp Fasteners',
        partName: 'M12 High-Tensile Axle U-Bolts, Saddle Nuts, Front Eye & Anti-Tramp Gr.8 Bolts',
        specification: '4× M12 U-bolts + 8× deep Nyloc nuts/washers + 6× 1/2" UNF Gr.8 clevis bolts/Nylocs (front eyes + TR1/TR2) + 4× roller pin circlips',
        qty: 34,
        unitLabel: 'pcs',
        isFastener: true,
      });
    } else if (rearSpring === 'standard-leaf') {
      // --- Standard Escort Semi-Elliptic Leaf Springs ---
      push({
        partCode: 'LF-ST-01',
        category: 'dampers-springs-arb',
        subAssembly: 'Standard Escort Leaf Springs',
        partName: '4-Leaf Semi-Elliptic Rear Spring Packs with Rolled Eyes (60 mm Wide)',
        specification: 'OEM / RS2000 4-leaf progressive steel spring pack (115–145 lb/in) with steel rebound clips',
        qty: 2,
        unitLabel: 'ea',
        isFastener: false,
      });
      push({
        partCode: 'LF-BU-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Standard Leaf & Rear Shackles',
        partName: 'Leaf Spring Front/Rear Eye & Chassis Shackle Bushes (Poly / Void Rubber)',
        specification: '6× bush sets (2× front spring eyes, 2× rear spring eyes, 2× upper chassis shackle bushes) + 6× crush sleeves',
        qty: 12,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'FST-LF-01',
        category: 'fasteners',
        subAssembly: 'Standard Leaf & Shackle Fasteners',
        partName: 'M12 Axle U-Bolts, Front Spring Eye Bolts & Twin-Plate Shackle Pins/Nuts',
        specification: '4× M12 U-bolts + 8× heavy nuts/washers + 2× 1/2" front eye bolts + 4× shackle cross-pins/Nylocs',
        qty: 26,
        unitLabel: 'pcs',
        isFastener: true,
      });
    } else if (isIrs) {
      const track = getEscortWheelTrackSpec(
        false,
        input.escortArchFlare ?? 'tarmac-1700',
        'tarmac-stagger'
      );
      const irsGeo = computeEscortIrsGeometry(input.escortIrsSpec, track.rearTrackHalfMm);

      push({
        partCode: 'IRS-SUB-01',
        category: 'links-arms-brackets',
        subAssembly: 'Chapman-Strut IRS Subframe (Conceptual Defaults)',
        partName: 'Bespoke Tubular Steel Rear IRS Subframe Cradle',
        specification: `Fabricated CDS cradle tying ±450 mm chassis rails to Sierra 7" diff (~${RETROPOWER_IRS_VERIFIED_FACTS.diffCasingEarWidthMm} mm ear width) & lower pivots (±${fmtMmInUnit(irsGeo.spec.inboardPivotHalfWidthMm, unit, 0)} CL)`,
        qty: 1,
        unitLabel: 'ea',
        isFastener: false,
      });
      push({
        partCode: 'IRS-ARM-01',
        category: 'links-arms-brackets',
        subAssembly: 'Chapman-Strut IRS Arms (Conceptual Defaults)',
        partName: 'Wide Tubular Steel Lower A-Frame Wishbones (Lotus Elan–Style, LH & RH)',
        specification: `Derived pivot-to-pivot span ${fmtMmInUnit(irsGeo.wishboneLengthMm, unit)} · inboard drop ${fmtMmInUnit(irsGeo.spec.lowerPivotOffsetZMm, unit, 0)} from axle CL`,
        qty: 2,
        unitLabel: 'ea',
        isFastener: false,
      });
      push({
        partCode: 'IRS-TOE-01',
        category: 'links-arms-brackets',
        subAssembly: 'Chapman-Strut IRS Arms (Conceptual Defaults)',
        partName: 'Adjustable Rear Toe-Control Links (LH & RH)',
        specification: 'Tubular turnbuckle rods with RH/LH male rod ends & jam nuts (locks toe under bump/droop)',
        qty: 2,
        unitLabel: 'ea',
        isFastener: false,
      });
      push({
        partCode: 'IRS-DIF-01',
        category: 'brakes-hubs',
        subAssembly: 'Chapman-Strut IRS Driveline (Verified Retropower Donor)',
        partName: `${RETROPOWER_IRS_VERIFIED_FACTS.diffModel}`,
        specification: `${RETROPOWER_IRS_VERIFIED_FACTS.diffCrownWheelMm} mm crown wheel · single through-bolt upper mount · user flange width ${fmtMmInUnit(irsGeo.spec.diffFlangeWidthMm, unit, 0)}`,
        qty: 1,
        unitLabel: 'ea',
        isFastener: false,
      });
      push({
        partCode: 'IRS-HS-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Chapman-Strut IRS Driveline (Verified Retropower Donor)',
        partName: `${RETROPOWER_IRS_VERIFIED_FACTS.cvJointDonor}`,
        specification: `Derived CV-to-CV length ${fmtMmInUnit(irsGeo.halfshaftLengthMm, unit)} per side (matched to ${fmtMmInUnit(irsGeo.wheelHalfTrackMm, unit, 0)} half-track) + 4× Lobro CV joints & ribbed boots`,
        qty: 2,
        unitLabel: 'ea',
        isFastener: false,
      });
      push({
        partCode: 'IRS-UP-01',
        category: 'dampers-springs-arb',
        subAssembly: 'Chapman-Strut IRS Corners (Verified Retropower Donor)',
        partName: `${RETROPOWER_IRS_VERIFIED_FACTS.uprightDonor}`,
        specification: `Static camber ${irsGeo.spec.staticCamberDeg.toFixed(2)}° · pressed wheel bearings + Chapman strut upper clamp`,
        qty: 2,
        unitLabel: 'ea',
        isFastener: false,
      });
      push({
        partCode: 'IRS-HUB-01',
        category: 'brakes-hubs',
        subAssembly: 'Chapman-Strut IRS Corners (Verified Retropower Donor)',
        partName: `${RETROPOWER_IRS_VERIFIED_FACTS.hubDonor}`,
        specification: '4×108 PCD rear hubs machined/sleeved to Freelander bearing bore',
        qty: 2,
        unitLabel: 'ea',
        isFastener: false,
      });
      push({
        partCode: 'IRS-DM-01',
        category: 'dampers-springs-arb',
        subAssembly: 'Chapman-Strut IRS Dampers (Verified Retropower Donor)',
        partName: `${RETROPOWER_IRS_VERIFIED_FACTS.damperDonor}`,
        specification: `Inclination ${irsGeo.spec.strutInclinationDeg.toFixed(1)}° · derived eye-to-eye ${fmtMmInUnit(irsGeo.strutEyeToEyeMm, unit)} · top mount ±${fmtMmInUnit(irsGeo.strutTopHalfYMm, unit)}`,
        qty: 2,
        unitLabel: 'ea',
        isFastener: false,
      });
      push({
        partCode: 'IRS-RJ-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Chapman-Strut IRS Joints & Bearings',
        partName: '1/2" / M14 Wishbone & Toe-Link Spherical Joints + Outer Ball Joints',
        specification: '8× inboard A-frame / toe-link spherical rod ends & PU bushes + 2× outer lower ball joints + 16× misalignment spacers',
        qty: 26,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'IRS-BRK-01',
        category: 'brakes-hubs',
        subAssembly: 'Chapman-Strut IRS Rear Brakes (Verified Retropower Donor)',
        partName: `${RETROPOWER_IRS_VERIFIED_FACTS.caliperDonor}`,
        specification: `Custom Ø${irsGeo.spec.rearDiscOdMm} mm discs + shortened top-hats (min barrel R ${irsGeo.minWheelInnerRadiusMm.toFixed(1)} mm · ${irsGeo.clears13InchWheel ? 'clears 13" steel wheel' : 'EXCEEDS 13" barrel'})`,
        qty: 4,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'FST-IRS-01',
        category: 'fasteners',
        subAssembly: 'Chapman-Strut IRS Fasteners',
        partName: 'Subframe M12, Diff Through-Bolt, Wishbone/Toe M12/1/2" UNF & Lobro CV Bolts',
        specification: '8× M12 subframe bolts/Nylocs + 3× diff mounting bolts + 12× wishbone/toe shear bolts/Nylocs + 24× M8/M10 12.9 CV flange bolts & flat washers',
        qty: 86,
        unitLabel: 'pcs',
        isFastener: true,
      });
    }

    // --- Rear Lateral Linkage: 6-Link Watts OR 5-Link Panhard (skipped if Leaf-Only) ---
    if (isWatts) {
      push({
        partCode: 'WAT-BG-01',
        category: 'links-arms-brackets',
        subAssembly: '6-Link Watts Linkage',
        partName: 'TIG Weld-In Tube Adaptors — 1" × 12 SWG to 7/16"-20 UNF',
        specification: '4130 Chrome-Moly (2× RH, 2× LH) for twin lateral rods WL1 / WL2',
        qty: 4,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'WAT-RJ-01',
        category: 'joints-bushes-bearings',
        subAssembly: '6-Link Watts Linkage',
        partName: 'Chrome-Moly Rose Joints (7/16" Bore × 7/16"-20 UNF Male)',
        specification: '2× RH + 2× LH PTFE-lined motorsport rod ends for WL1 / WL2',
        qty: 4,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'WAT-BR-01',
        category: 'joints-bushes-bearings',
        subAssembly: '6-Link Watts Linkage',
        partName: 'Sealed Angular-Contact Watts Bellcrank Center Bearing',
        specification: 'Double-row sealed radial/axial bearing pressed in 12 mm rocker hub',
        qty: 1,
        unitLabel: 'ea',
        isFastener: false,
      });
      push({
        partCode: 'WAT-SP-01',
        category: 'joints-bushes-bearings',
        subAssembly: '6-Link Watts Linkage',
        partName: 'Watts Linkage Misalignment Spacers & Hardened Center Thrust Washer',
        specification: '8× 7/16" spacers (4× 46 mm tower jaw, 4× 24 mm fork) + 1× 2 mm thrust shim',
        qty: 9,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'WAT-SL-01',
        category: 'joints-bushes-bearings',
        subAssembly: '6-Link Watts Linkage',
        partName: 'Nitrile Rod-End Dust Seals (7/16" Bore)',
        specification: '2× seals per Watts rod end',
        qty: 8,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'FST-WAT-01',
        category: 'fasteners',
        subAssembly: '6-Link Watts Hardware',
        partName: 'M16 × 65 mm (or 5/8"-18 UNF) Watts Center Spindle Bolt',
        specification: 'DIN 931 Grade 10.9 hex bolt anchoring rocker to diff cover carrier',
        qty: 1,
        unitLabel: 'pc',
        isFastener: true,
      });
      push({
        partCode: 'FST-WAT-02',
        category: 'fasteners',
        subAssembly: '6-Link Watts Hardware',
        partName: 'M16 Nyloc Nut & 2× Hardened Flat Washers',
        specification: 'DIN 985 Class 10 Nyloc + DIN 125 HV200 washers for center pivot',
        qty: 3,
        unitLabel: 'pcs',
        isFastener: true,
      });
      push({
        partCode: 'FST-WAT-03',
        category: 'fasteners',
        subAssembly: '6-Link Watts Hardware',
        partName: '7/16"-20 UNF Clevis Bolts (2× 2.75" Tower, 2× 1.75" Rocker Fork)',
        specification: 'SAE Grade 8 / AN7 hex bolts with unthreaded bearing shank',
        qty: 4,
        unitLabel: 'pcs',
        isFastener: true,
      });
      push({
        partCode: 'FST-WAT-04',
        category: 'fasteners',
        subAssembly: '6-Link Watts Hardware',
        partName: '7/16"-20 UNF Nyloc Nuts & 8× Hardened AN Washers',
        specification: '4× AN365 Nyloc lock nuts + 8× AN960-716 flat washers',
        qty: 12,
        unitLabel: 'pcs',
        isFastener: true,
      });
      push({
        partCode: 'FST-WAT-05',
        category: 'fasteners',
        subAssembly: '6-Link Watts Hardware',
        partName: '7/16"-20 UNF Half Jam Nuts (2× RH, 2× LH)',
        specification: 'Grade 8 zinc lock nuts for lateral rod turnbuckle adjustment',
        qty: 4,
        unitLabel: 'pcs',
        isFastener: true,
      });
    } else if (isPanhard) {
      push({
        partCode: 'PAN-BG-01',
        category: 'links-arms-brackets',
        subAssembly: '5th-Link Panhard Rod',
        partName: 'TIG Weld-In Tube Adaptors — 1" × 12 SWG to 1/2"-20 UNF',
        specification: '4130 Chrome-Moly (1× RH, 1× LH) for 28¼" Panhard tube PR1',
        qty: 2,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'PAN-RJ-01',
        category: 'joints-bushes-bearings',
        subAssembly: '5th-Link Panhard Rod',
        partName: 'Heavy-Duty Chrome-Moly Rose Joints (1/2" Bore × 1/2"-20 UNF Male)',
        specification: '1× RH + 1× LH PTFE-lined motorsport XMR/XML-8 rod ends',
        qty: 2,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'PAN-SP-01',
        category: 'joints-bushes-bearings',
        subAssembly: '5th-Link Panhard Rod',
        partName: 'High-Misalignment Billet Spacers & Nitrile Seals (1/2" Bore)',
        specification: '4× misalignment spacers (50 mm / 46 mm jaws) + 4× nitrile dust seals',
        qty: 8,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'FST-PAN-01',
        category: 'fasteners',
        subAssembly: '5th-Link Panhard Hardware',
        partName: '1/2"-20 UNF × 3.0" Grade 8 Clevis Bolts, Nylocs & Washers',
        specification: '2× AN8 bolts, 2× Nyloc nuts, 4× AN960-816 flat washers',
        qty: 8,
        unitLabel: 'pcs',
        isFastener: true,
      });
      push({
        partCode: 'FST-PAN-02',
        category: 'fasteners',
        subAssembly: '5th-Link Panhard Hardware',
        partName: '1/2"-20 UNF Half Jam Nuts (1× RH, 1× LH)',
        specification: 'Grade 8 lock nuts for Panhard lateral centring adjustment',
        qty: 2,
        unitLabel: 'pcs',
        isFastener: true,
      });
    }

    // --- Rear Dampers, Springs (if Coilover), Turrets & Atlas Axle Saddles ---
    if (rearSpring === 'coilover-4link') {
      push({
        partCode: 'RCV-DM-01',
        category: 'dampers-springs-arb',
        subAssembly: 'Rear Coilovers & Turrets',
        partName: 'Bilstein Group 4 Rear Coilover Damper Units (2.25" Threaded Body)',
        specification: 'Inverted/monotube gas damper, 463 mm static eye-to-top pin, ±80 mm travel, welded lower Rose-joint eye',
        qty: 2,
        unitLabel: 'ea',
        isFastener: false,
      });
      push({
        partCode: 'RCV-SP-01',
        category: 'dampers-springs-arb',
        subAssembly: 'Rear Coilovers & Turrets',
        partName: '2.25" ID Rear Helical Coil Springs + Perches, Lock Rings & Top Hats',
        specification: '2× 10.5"–12" coil springs (160–225 lb/in rally tarmac/forest), 2× alloy perches, 2× lock rings, 2× top collars',
        qty: 8,
        unitLabel: 'pcs',
        isFastener: false,
      });
    } else if (rearSpring === 'slipper-leaf') {
      push({
        partCode: 'RDM-GS-01',
        category: 'dampers-springs-arb',
        subAssembly: 'Turreted Gas Dampers (Slipper Spec)',
        partName: 'Bilstein Group 4 Turreted Monotube Rear Gas Dampers (Non-Coilover)',
        specification: 'Upright Ø46 mm monotube gas damper (no helical coil/perches), 463 mm eye-to-top pin, welded 1/2" Rose lower eye',
        qty: 2,
        unitLabel: 'ea',
        isFastener: false,
      });
    } else if (!isIrs) {
      push({
        partCode: 'RDM-ST-01',
        category: 'dampers-springs-arb',
        subAssembly: 'Standard Underfloor Rear Dampers',
        partName: 'Bilstein / Spax Inclined Non-Coilover Rear Telescopic Dampers',
        specification: 'Underfloor angled rear shock absorbers (no boot turrets), mounting between under-arch studs & lower leaf U-bolt plate pins',
        qty: 2,
        unitLabel: 'ea',
        isFastener: false,
      });
      push({
        partCode: 'RDM-BU-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Standard Underfloor Rear Dampers',
        partName: 'Inclined Damper Poly / Rubber Eye Bushes & Upper Stem Donuts',
        specification: '4× lower eye bushes + 4× upper boot-floor mounting donuts & cupped washers',
        qty: 8,
        unitLabel: 'pcs',
        isFastener: false,
      });
    }

    if (rearSpring !== 'standard-leaf' && !isIrs) {
      push({
        partCode: 'RCV-BM-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Rear Turreted Dampers',
        partName: 'Progressive Polyurethane Damper Bump Stops',
        specification: '28 mm progressive yellow PU shaft bumpers (Ø38 mm OD)',
        qty: 2,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'RCV-BU-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Rear Turreted Dampers',
        partName: 'Upper Turret Compliant Twin Elastomer Donut Bushes & Crush Sleeves',
        specification: '4× EPDM/nitrile stepped donuts (2/side) + 2× spherical steel crush sleeves for bind-free tilt',
        qty: 6,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'RCV-RJ-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Rear Turreted Dampers',
        partName: 'Lower Damper Spherical Monoballs, Misalignment Spacers & Nitrile Seals',
        specification: '2× 1/2" ID spherical bearings + 4× billet spacers (46 mm jaw) + 4× nitrile dust seals',
        qty: 10,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'FST-RCV-01',
        category: 'fasteners',
        subAssembly: 'Rear Turreted Damper Fasteners',
        partName: '1/2"-20 UNF × 3.0" Lower Damper Clevis Bolts, Nylocs & Washers',
        specification: '2× Gr. 8 bolts, 2× Nyloc nuts, 4× AN960-816 hardened washers',
        qty: 8,
        unitLabel: 'pcs',
        isFastener: true,
      });
      push({
        partCode: 'FST-RCV-02',
        category: 'fasteners',
        subAssembly: 'Rear Turreted Damper Fasteners',
        partName: 'Upper Turret Gold-Cad Cupped Washers & Stem Nyloc Top Nuts',
        specification: '4× heavy cupped retaining washers (2/side) + 2× M12×1.25 / 1/2" UNF Nyloc nuts',
        qty: 6,
        unitLabel: 'pcs',
        isFastener: true,
      });
    }

    if (!isIrs) {
      push({
        partCode: 'AXL-SD-01',
        category: 'links-arms-brackets',
        subAssembly: 'Atlas Axle Brace (Sec 6.2)',
        partName: 'Underslung Axle Brace Weld-On Tube Saddles & Diff Cradle',
        specification: '2× curved 78 mm OD tube saddles + 1× central diff dropout weld cradle for AX1',
        qty: 3,
        unitLabel: 'pcs',
        isFastener: false,
      });
    }

    // --- Front Suspension: WCXM, TCAs, McPherson Struts & Top Mounts ---
    push({
      partCode: 'FRT-WX-01',
      category: 'links-arms-brackets',
      subAssembly: 'Front Crossmember (WCXM)',
      partName: 'World Cup Crossmember (WCXM) Fabricated Beam & TCA Pickup Ears',
      specification: 'Heavy-duty fabricated box crossmember with lowered Gr.4 rack mounts & twin engine tower gussets',
      qty: 1,
      unitLabel: 'ea',
      isFastener: false,
    });
    push({
      partCode: 'FRT-WX-02',
      category: 'joints-bushes-bearings',
      subAssembly: 'Front Crossmember (WCXM)',
      partName: 'WCXM Chassis Rail Steel Crush Tubes & Competition Engine Mount Bushes',
      specification: '8× internal rail crush sleeves + 2× Pinto/BDA heavy-duty poly/rubber engine mount insulators',
      qty: 10,
      unitLabel: 'pcs',
      isFastener: false,
    });
    push({
      partCode: 'FRT-TCA-01',
      category: 'links-arms-brackets',
      subAssembly: 'Front Track Control Arms',
      partName: 'Group 4 Forged / In-Situ Adjustable Track Control Arms (LH & RH)',
      specification: 'High-strength chromoly/forged lower TCAs (WCXM pivot to outer balljoint)',
      qty: 2,
      unitLabel: 'ea',
      isFastener: false,
    });
    push({
      partCode: 'FRT-TCA-02',
      category: 'joints-bushes-bearings',
      subAssembly: 'Front Track Control Arms',
      partName: 'Inner TCA Poly/Elastomer Bushings & Steel Crush Sleeves',
      specification: '2× heavy-duty inner bushes + 2× 42 mm steel crush tubes (1/2" bore)',
      qty: 4,
      unitLabel: 'pcs',
      isFastener: false,
    });
    push({
      partCode: 'FRT-KN-01',
      category: 'dampers-springs-arb',
      subAssembly: 'Front Knuckles & Balljoints',
      partName: 'Forged Lower Stub Knuckles, Outer Balljoints & Elastomer Dust Boots',
      specification: '2× Group 4 forged stub axles/steering arms + 2× lower taper balljoints + 2× nitrile dust boots',
      qty: 6,
      unitLabel: 'pcs',
      isFastener: false,
    });
    push({
      partCode: 'FRT-ST-01',
      category: 'dampers-springs-arb',
      subAssembly: 'Front McPherson Struts',
      partName: 'Bilstein 50 mm Inverted Group 4 Front Strut Legs + Coilover Sleeves',
      specification: '2× wedged/gusseted strut casings, 2× Bilstein 300/70 inserts, 2× threaded alloy sleeves, perches & lock rings',
      qty: 2,
      unitLabel: 'ea',
      isFastener: false,
    });
    push({
      partCode: 'FRT-ST-02',
      category: 'dampers-springs-arb',
      subAssembly: 'Front McPherson Struts',
      partName: '2.25" ID Front Coilover Springs, Alloy Top Hats & Bump Stops',
      specification: '2× front coil springs (275–350 lb/in tarmac/190 lb/in gravel) + 2× billet top hats + 2× PU bump stops',
      qty: 6,
      unitLabel: 'pcs',
      isFastener: false,
    });
    push({
      partCode: 'FRT-TM-01',
      category: 'joints-bushes-bearings',
      subAssembly: 'Front Strut Top Mounts',
      partName: 'Billet Alloy Roller/Spherical Strut Top Mounts & Elastomer Isolators',
      specification: '2× CNC eccentric/concentric mounts with roller thrust bearing + spherical monoball + 2× 3 mm isolator pads',
      qty: 4,
      unitLabel: 'pcs',
      isFastener: false,
    });
    push({
      partCode: 'FST-FRT-01',
      category: 'fasteners',
      subAssembly: 'Front WCXM & TCA Fasteners',
      partName: '7/16" UNF × 4.0" (or M10×100) Gr. 10.9 WCXM Rail Bolts, Washers & Nylocs',
      specification: '8× vertical rail bolts + 16× hardened M10 washers + 8× M10 Nyloc nuts',
      qty: 32,
      unitLabel: 'pcs',
      isFastener: true,
    });
    push({
      partCode: 'FST-FRT-02',
      category: 'fasteners',
      subAssembly: 'Front WCXM & TCA Fasteners',
      partName: '7/16" UNF × 3.5" Engine Mount Through-Bolts & 1/2" UNF Inner TCA Bolts',
      specification: '2× 7/16" engine bolts + 2× 1/2"×3" TCA pivot bolts + 8× flat washers + 4× Nyloc nuts',
      qty: 16,
      unitLabel: 'pcs',
      isFastener: true,
    });
    push({
      partCode: 'FST-FRT-03',
      category: 'fasteners',
      subAssembly: 'Front Strut & Balljoint Fasteners',
      partName: 'Balljoint Pinch Bolts (M10×45), Strut Top Studs (M8×25) & SB1 Clevis Bolts',
      specification: '2× M10 pinch bolts/Nylocs/washers + 2× balljoint taper nuts + 6× M8 top mount studs/nuts/washers + 4× M10×45 SB1 bolts/nuts/8× washers',
      qty: 42,
      unitLabel: 'pcs',
      isFastener: true,
    });
    push({
      partCode: 'FST-FRT-04',
      category: 'fasteners',
      subAssembly: 'Front Strut Top Fasteners',
      partName: 'Strut Piston Top Nyloc Retaining Nuts',
      specification: '2× M14×1.5 / M16×1.5 flanged high-tensile Nyloc nuts + heavy washers',
      qty: 4,
      unitLabel: 'pcs',
      isFastener: true,
    });

    // --- Conditional Front TCA Locator: Double-Width Anti-Dive ARB vs Compression Struts ---
    if (isArb) {
      push({
        partCode: 'ARB-BR-01',
        category: 'dampers-springs-arb',
        subAssembly: 'Fwd Double-Width Anti-Dive ARB',
        partName: 'Ø24 mm Spring-Steel Forward-Mounted Anti-Roll Bar (Swept Gr.4 Arms)',
        specification: '900 mm central torsion span × Ø24 mm EN45 spring steel, forged outer TCA stems (M12×1.5 threaded)',
        qty: 1,
        unitLabel: 'ea',
        isFastener: false,
      });
      push({
        partCode: 'ARB-BU-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Fwd Double-Width Anti-Dive ARB',
        partName: '32 mm Rally Polyurethane Double-Width D-Bushes (2× per Chassis Rail)',
        specification: 'Shore 80A/90A yellow PU D-bushes, Ø24 mm ID with anti-chafe inner sleeves',
        qty: 4,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'ARB-LC-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Fwd Double-Width Anti-Dive ARB',
        partName: 'Billet Aluminum Lateral Locking Collars (Ø24 mm Bore)',
        specification: '4× split/grub-screw lateral location collars preventing bar side-shift',
        qty: 4,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'ARB-BU-02',
        category: 'joints-bushes-bearings',
        subAssembly: 'Fwd Double-Width Anti-Dive ARB',
        partName: 'Outer TCA Polyurethane Anti-Dive Compression Cupped Bushes',
        specification: '4× heavy-duty Shore 90A tapered PU bushes sandwiching outer TCA lugs (2/side)',
        qty: 4,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'FST-ARB-01',
        category: 'fasteners',
        subAssembly: 'Fwd ARB Anti-Dive Fasteners',
        partName: 'M10 × 135 mm Grade 10.9 Rail + 47 mm Anti-Dive Drop Block Through-Bolts',
        specification: '8× DIN 931 Gr. 10.9 bolts + 16× M10 heavy flat washers + 8× M10 Nyloc nuts',
        qty: 32,
        unitLabel: 'pcs',
        isFastener: true,
      });
      push({
        partCode: 'FST-ARB-02',
        category: 'fasteners',
        subAssembly: 'Fwd ARB Double-Width Fasteners',
        partName: 'M10 × 30 mm Grade 10.9 Double-Width U-Clamp Studs/Bolts, Washers & Nylocs',
        specification: '8× clamp studs/bolts (2 per U-clamp) + 16× M10 washers + 8× M10 Nyloc nuts + 8× M6 collar grub screws',
        qty: 40,
        unitLabel: 'pcs',
        isFastener: true,
      });
      push({
        partCode: 'FST-ARB-03',
        category: 'fasteners',
        subAssembly: 'Fwd ARB Outer TCA Fasteners',
        partName: 'Gold-Cad Cupped Retaining Washers, M12 Flat Washers & M12×1.5 Nyloc Nuts',
        specification: '4× 39 mm cupped washers + 2× M12 washers + 2× M12×1.5 Gr. 10 Nyloc nuts',
        qty: 8,
        unitLabel: 'pcs',
        isFastener: true,
      });
    } else {
      push({
        partCode: 'CMP-RD-01',
        category: 'links-arms-brackets',
        subAssembly: 'Front Compression Struts (Sec 3.2)',
        partName: 'Adjustable Group 4 Front Compression Strut Rods (LH & RH)',
        specification: 'Ø19 mm chromoly threaded tension/compression rods with outer TCA eye & caster threads',
        qty: 2,
        unitLabel: 'ea',
        isFastener: false,
      });
      push({
        partCode: 'CMP-BU-01',
        category: 'joints-bushes-bearings',
        subAssembly: 'Front Compression Struts (Sec 3.2)',
        partName: 'Compression Strut Chassis Rail & Outer TCA Compliance Bushes',
        specification: '4× chassis U-bracket elastomer/poly bushes + 2× outer TCA compliance bushes',
        qty: 6,
        unitLabel: 'pcs',
        isFastener: false,
      });
      push({
        partCode: 'FST-CMP-01',
        category: 'fasteners',
        subAssembly: 'Compression Strut Fasteners',
        partName: 'Cupped Steel Retaining Washers, 1/2" UNF Adjuster/Jam Nuts & Nylocs',
        specification: '4× 40 mm heavy cupped washers + 4× 1/2" UNF jam nuts + 2× 1/2" UNF Nylocs + 2× M12×70 outer TCA bolts/washers/Nylocs',
        qty: 18,
        unitLabel: 'pcs',
        isFastener: true,
      });
    }

    // --- Group 4 Brakes & Wheel Hubs (escortBrakes3d.ts) ---
    push({
      partCode: 'BRK-FR-01',
      category: 'brakes-hubs',
      subAssembly: 'Front Brakes & Hubs (Sec 7)',
      partName: 'Front Ø267×21 mm Vented Cast-Iron Discs, Alloy Bells & Billet Hubs',
      specification: '2× 267 mm vented grooved rotors, 2× anodized alloy bells, 2× billet alloy 4×108 PCD hubs + tapered wheel bearings',
      qty: 6,
      unitLabel: 'pcs',
      isFastener: false,
    });
    push({
      partCode: 'BRK-FR-02',
      category: 'brakes-hubs',
      subAssembly: 'Front Brakes & Hubs (Sec 7)',
      partName: 'AP Racing CP2361 4-Pot Calipers & Billet Radial Mount Brackets',
      specification: '2× AP CP2361 calipers (Ø41.3 mm opposing pistons) + 2× CNC alloy strut-to-caliper adapter brackets',
      qty: 4,
      unitLabel: 'pcs',
      isFastener: false,
    });
    if (!isIrs) {
      push({
        partCode: 'BRK-RR-01',
        category: 'brakes-hubs',
        subAssembly: 'Rear Atlas Brakes (Sec 7)',
        partName: 'Rear Ø240×10 mm Solid/Grooved Discs, Alloy Hats & AP CP2383 2-Pot Calipers',
        specification: '2× 240 mm rear rotors + 2× alloy hats + 2× AP CP2383 calipers + 2× 8 mm weld-on Atlas axle caliper brackets',
        qty: 8,
        unitLabel: 'pcs',
        isFastener: false,
      });
    }
    push({
      partCode: 'FST-BRK-01',
      category: 'fasteners',
      subAssembly: 'Brake Caliper & Disc Bobbins',
      partName: '5/16" UNF Disc-to-Bell Bobbin Bolts, Caliper M12/M10 Gr. 12.9 Bolts & Wheel Studs',
      specification: '24× disc bobbin bolts/nuts + 4× M12×40 & 4× M10×35 Gr. 12.9 caliper bolts/washers + 16× M12×1.5 Gr. 10.9 wheel studs & open wheel nuts',
      qty: 72,
      unitLabel: 'pcs',
      isFastener: true,
    });
  } else if (
    input.templateId === 'locost-chassis' ||
    input.templateId === 'haynes-roadster'
  ) {
    const isLiveAxle = input.kitSpec?.rearAxleType === 'live-axle';
    const wishboneCount = isLiveAxle ? 4 : 8; // front pair U/L + optional rear IRS U/L
    const rodEndQty = isLiveAxle ? 14 : 16; // balljoint/M18 rod ends + 4-link/Panhard rod ends

    push({
      partCode: 'KIT-DM-01',
      category: 'dampers-springs-arb',
      subAssembly: 'Front & Rear Coilovers',
      partName: 'Adjustable Alloy Coilover Dampers (1.9" / 2.25" Coil Springs)',
      specification: '4× Protech / Gaz / Spax bump-rebound adjustable dampers (300–350 mm open length) + 4× springs & perches',
      qty: 4,
      unitLabel: 'ea',
      isFastener: false,
    });
    push({
      partCode: 'KIT-UP-01',
      category: 'dampers-springs-arb',
      subAssembly: 'Uprights & Steering',
      partName: 'Front & Rear Uprights, Steering Rack & Track-Rod Ends',
      specification:
        '2× Cortina/Sierra front uprights + 2× upper mushroom adaptors + 1× Escort Mk2 quick steering rack + 2× track-rod ends',
      qty: 7,
      unitLabel: 'pcs',
      isFastener: false,
    });
    push({
      partCode: 'KIT-RJ-01',
      category: 'joints-bushes-bearings',
      subAssembly: 'Wishbone & Link Pivots',
      partName: 'Polyurethane Top-Hat Bushes, Steel Crush Tubes & M18/1/2" Rod Ends',
      specification: `${wishboneCount * 4}× PU top-hat bushes + ${wishboneCount * 2}× crush tubes + ${rodEndQty}× rod-end/transit drag-link joints & weld bungs`,
      qty: wishboneCount * 6 + rodEndQty,
      unitLabel: 'pcs',
      isFastener: false,
    });
    push({
      partCode: 'FST-KIT-01',
      category: 'fasteners',
      subAssembly: 'Wishbone & Coilover Hardware',
      partName: 'M10 / M12 × 65–80 mm Grade 10.9 Pivot Bolts, Nyloc Nuts & Flat Washers',
      specification: `${wishboneCount * 2 + 8}× Gr. 10.9 bolts (wishbone & shock eyes) + matching Nylocs + 2× heavy flat washers per bolt`,
      qty: (wishboneCount * 2 + 8) * 4,
      unitLabel: 'pcs',
      isFastener: true,
    });
    push({
      partCode: 'FST-KIT-02',
      category: 'fasteners',
      subAssembly: 'Rod-End & Balljoint Lock Nuts',
      partName: 'M18×1.5 / 1/2" UNF Jam Nuts & Lower Balljoint Pinch Bolts/Nylocs',
      specification: `${rodEndQty}× rod-end lock nuts + 4× M10 balljoint/rack clamp bolts, washers & Nyloc nuts`,
      qty: rodEndQty + 12,
      unitLabel: 'pcs',
      isFastener: true,
    });
  } else if (input.templateId === 'peugeot-205-pts') {
    push({
      partCode: 'PTS-ST-01',
      category: 'dampers-springs-arb',
      subAssembly: 'Front PTS McPherson Struts',
      partName: 'Bilstein PTS Group A Front Coilovers, Top Mounts & Rear Torsion Dampers',
      specification: '2× front inverted coilover struts + 2× alloy spherical top mounts + 2× rear Bilstein Gr.A dampers + PTS 21 mm torsion bars',
      qty: 8,
      unitLabel: 'pcs',
      isFastener: false,
    });
    push({
      partCode: 'PTS-WB-01',
      category: 'joints-bushes-bearings',
      subAssembly: 'Front Subframe & Wishbones',
      partName: 'PTS Group A Spherical / Hard-Rubber Wishbone Bushes & Balljoints',
      specification: '4× competition lower wishbone inner bushes + 2× outer balljoints + 2× Ø22 mm ARB PU D-bushes & drop links',
      qty: 8,
      unitLabel: 'pcs',
      isFastener: false,
    });
    push({
      partCode: 'FST-PTS-01',
      category: 'fasteners',
      subAssembly: 'PTS Suspension & Skid Fasteners',
      partName: 'M10/M12 Gr. 10.9 Subframe/Wishbone Bolts, Sump Guard Bolts & FIA M8 Cage Bolts',
      specification: '6× M10 countersunk skid-plate bolts + 8× M10/M12 wishbone/strut brace bolts + 18× M8 8.8 plinth bolts + Nylocs + washers',
      qty: 96,
      unitLabel: 'pcs',
      isFastener: true,
    });
  } else if (input.templateId === 'rs200-spaceframe') {
    push({
      partCode: 'RS2-DM-01',
      category: 'dampers-springs-arb',
      subAssembly: '4-Corner Adjustable Coilovers',
      partName: 'Double-Wishbone Alloy Coilover Dampers & 2.25" Springs (2,530 mm WB)',
      specification: '4× Protech/Nitron/Gaz 2-way coilover dampers (340–370 mm open length, 42/58% F/R spring bias) + spherical rose-joint eyelets',
      qty: 4,
      unitLabel: 'ea',
      isFastener: false,
    });
    push({
      partCode: 'RS2-UP-01',
      category: 'dampers-springs-arb',
      subAssembly: 'Front & Path-1 Rear Uprights',
      partName: '4-Corner Donor Hub Uprights, Quick Steering Rack & Locked Rear Toe Arms',
      specification: '2× front double-wishbone uprights + 2× donor FWD front uprights adapted mid-rear + 1× 2.4-turn steering rack + 2× rigid rear toe-control tie-rods',
      qty: 7,
      unitLabel: 'pcs',
      isFastener: false,
    });
    push({
      partCode: 'RS2-PT-01',
      category: 'links-arms-brackets',
      subAssembly: 'Path-1 Transverse Cradle & Cooling Spine',
      partName: 'Transverse Engine/Transaxle Poly Mounts, Subframe Shear Bolts & 38 mm Coolant Pipes',
      specification: '4× poly-bushed transverse engine/gearbox mounts + 8× M12 subframe crush-sleeve shear bolts + 2× Ø38 mm beaded alloy backbone coolant pipes',
      qty: 14,
      unitLabel: 'pcs',
      isFastener: false,
    });
    push({
      partCode: 'RS2-RJ-01',
      category: 'joints-bushes-bearings',
      subAssembly: 'Wishbone & Toe-Link Spherical Joints',
      partName: 'M14/M16 Chromoly Male Rod Ends, Top-Hat Misalignment Bushes & Weld Bungs',
      specification: '16× wishbone inner bushes/rod ends + 4× outer ball-joints + 4× M12×1.5 RH/LH locked rear toe-link rod ends & weld bungs',
      qty: 24,
      unitLabel: 'pcs',
      isFastener: false,
    });
    push({
      partCode: 'FST-RS2-01',
      category: 'fasteners',
      subAssembly: 'Spaceframe Subframe, Wishbone & IVA Hardware',
      partName: 'M10/M12 Gr. 10.9 Wishbone/Toe-Link Bolts, Subframe M12 Bolts, Nylocs & Hard Washers',
      specification: '24× M10/M12 Gr. 10.9 shear bolts + matching Nylocs + heavy flat washers + jam nuts + IVA M8 bulkhead dome fasteners',
      qty: 112,
      unitLabel: 'pcs',
      isFastener: true,
    });
  } else {
    // Spec Miata & general rollcage chassis
    push({
      partCode: 'GEN-SUS-01',
      category: 'dampers-springs-arb',
      subAssembly: 'Suspension Struts & Coilovers',
      partName:
        input.templateId === 'spec-miata'
          ? 'Spec Miata Bilstein Coilover Kit, Fat Cat Top Hats & Eibach Springs'
          : 'Adjustable Coilover Dampers & Helical Coil Springs (4-Corner Set)',
      specification:
        input.templateId === 'spec-miata'
          ? '4× Bilstein spec dampers, 4× threaded sleeves, 700F/325R Eibach springs, 4× upper hats & bump stops'
          : '4× competition coilover dampers, coil springs, perches & upper compliant top mounts',
      qty: 4,
      unitLabel: 'corners',
      isFastener: false,
    });
    push({
      partCode: 'FST-GEN-01',
      category: 'fasteners',
      subAssembly: 'Chassis Plinth & Suspension Fasteners',
      partName: 'Grade 10.9 M10/M12 Damper Mount Bolts, M8 Floor Plinth Bolts, Nylocs & Washers',
      specification: '8× M10×65 damper eye bolts + 8× M10 Nylocs + 16× flat washers + 24× M8×30 Gr. 10.9 cage plinth bolts/Nylocs/washers',
      qty: 104,
      unitLabel: 'pcs',
      isFastener: true,
    });
  }

  const totalLineItems = items.length;
  const totalPieceCount = items.reduce((acc, it) => acc + it.qty, 0);
  const totalFastenerCount = items
    .filter((it) => it.isFastener)
    .reduce((acc, it) => acc + it.qty, 0);

  return {
    projectName: input.projectName || 'FormMet Chassis',
    configSummary: getConfigSummary(input),
    unit,
    items,
    totalLineItems,
    totalPieceCount,
    totalFastenerCount,
    tubularLinkCount: suspMembers.length,
  };
}

export function exportSuspensionPartsPDF(
  input: CageAssemblyInput,
  result: CageAssemblyResult,
  unit: UnitSystem
): void {
  const summary = buildSuspensionPartsList(input, result, unit);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;

  // Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setFillColor(2, 132, 199); // sky-600 accent bar
  doc.rect(0, 28, pageWidth, 1.5, 'F');

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('FORMMET ENGINEERING · SUSPENSION HARDWARE & FASTENERS BOM', margin, 8.5);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(summary.projectName, margin, 16.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(226, 232, 240);
  doc.text(summary.configSummary, margin, 23);

  const dateStr = new Date().toISOString().slice(0, 10);
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Units: ${unit === 'in' ? 'Imperial (in)' : 'Metric (mm)'} · ${dateStr}`,
    pageWidth - margin,
    16.5,
    { align: 'right' }
  );
  doc.text(
    `Standard: ${input.ruleStandard.toUpperCase()}`,
    pageWidth - margin,
    23,
    { align: 'right' }
  );

  // KPI Strip
  const kpiY = 34;
  const kpiW = (pageWidth - margin * 2 - 9) / 4;
  const kpis: Array<{ label: string; value: string }> = [
    { label: 'UNIQUE LINE ITEMS', value: String(summary.totalLineItems) },
    { label: 'TOTAL HARDWARE QTY', value: `${summary.totalPieceCount} pcs` },
    { label: 'TOTAL FASTENERS', value: `${summary.totalFastenerCount} pcs` },
    { label: 'TUBULAR LINKS', value: `${summary.tubularLinkCount} tubes` },
  ];

  kpis.forEach((k, i) => {
    const x = margin + i * (kpiW + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(x, kpiY, kpiW, 13, 1.5, 1.5, 'FD');

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text(k.label, x + 3, kpiY + 4.5);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(k.value, x + 3, kpiY + 10.5);
  });

  let cursorY = 52;
  const orderedCategories: SuspensionPartCategory[] = [
    'links-arms-brackets',
    'joints-bushes-bearings',
    'dampers-springs-arb',
    'brakes-hubs',
    'fasteners',
  ];

  for (const cat of orderedCategories) {
    const catItems = summary.items.filter((it) => it.category === cat);
    if (catItems.length === 0) continue;

    if (cursorY > pageHeight - 36) {
      doc.addPage();
      cursorY = 16;
    }

    // Category Section Bar
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, cursorY, pageWidth - margin * 2, 6.5, 'FD');
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(CATEGORY_TITLES[cat], margin + 2.5, cursorY + 4.5);
    cursorY += 7.5;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: margin, right: margin, bottom: 14 },
      head: [['[ ]', 'Code', 'Sub-Assembly', 'Part / Hardware Description', 'Specification & Size', 'Qty', 'Unit']],
      body: catItems.map((it) => [
        '[  ]',
        it.partCode,
        it.subAssembly,
        it.partName,
        it.specification,
        String(it.qty),
        it.unitLabel,
      ]),
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 7.4,
        cellPadding: 1.8,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
        valign: 'middle',
      },
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.2,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center', font: 'courier' },
        1: { cellWidth: 19, font: 'courier', fontStyle: 'bold' },
        2: { cellWidth: 31 },
        3: { cellWidth: 48, fontStyle: 'bold' },
        4: { cellWidth: 60 },
        5: { cellWidth: 10, halign: 'right', font: 'courier', fontStyle: 'bold' },
        6: { cellWidth: 10, halign: 'center' },
      },
    });

    const tableMeta = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable;
    cursorY = (tableMeta?.finalY ?? cursorY + 20) + 5;
  }

  // Page Footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${summary.projectName} · Suspension Hardware & Fasteners List (${summary.configSummary})`,
      margin,
      pageHeight - 6
    );
    doc.text(
      `Page ${p} of ${totalPages}`,
      pageWidth - margin,
      pageHeight - 6,
      { align: 'right' }
    );
  }

  const slug = (input.projectName || 'chassis')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(`${slug || 'chassis'}-suspension-parts-list.pdf`);
}

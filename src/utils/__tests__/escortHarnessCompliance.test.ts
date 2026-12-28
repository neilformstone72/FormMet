import { describe, expect, it } from 'vitest';
import { ESCORT_HARNESS_ANCHOR_SPEC } from '../escortCockpit3d';
import {
  buildCageGeometryFromTemplate,
  createDefaultEscortDimensions,
  createDefaultPrimarySpec,
  createDefaultSecondarySpec,
} from '../cageTemplates';
import { calculateCageAssembly } from '../cageAssemblyMath';

describe('Escort Mk2 FIA Appendix J Art. 253.6 & Motorsport UK NCR Ch. 7 App. 7 harness compliance', () => {
  it('places Main Hoop M2 shoulder harness bar within 0° to -20° downward and 10°–25° FHR/HANS convergence', () => {
    const dims = createDefaultEscortDimensions('mm');
    const built = buildCageGeometryFromTemplate(
      'escort-gr4',
      dims,
      createDefaultPrimarySpec('mm'),
      createDefaultSecondarySpec('mm'),
      'mm'
    );

    const hml = built.nodes.find((n) => n.id === 'HML')!;
    const s = ESCORT_HARNESS_ANCHOR_SPEC;
    const slotX = s.driverSeatBaseX + s.shoulderSlotOffsetX;
    const slotZ = s.seatBaseAboveFloorMm + s.shoulderSlotHeightAboveSeatBase;

    const spanFromSlotMm = slotX - hml.x;
    const spanFromFaceMm = slotX + 10 - hml.x;
    const dropMm = hml.z - slotZ;

    // Must clear >= 90 mm FIA minimum behind seat back
    expect(spanFromSlotMm).toBeGreaterThanOrEqual(90);

    // Downward angle must be inside 0° to -20° (FHR/HANS & MSUK App. 7)
    const angleDeg = (Math.atan2(dropMm, spanFromSlotMm) * 180) / Math.PI;
    expect(angleDeg).toBeLessThanOrEqual(0);
    expect(angleDeg).toBeGreaterThanOrEqual(-20);
    expect(angleDeg).toBeCloseTo(-11.1, 1);

    // Total inward FHR/HANS convergence between left & right straps (FIA 10°–25°, ~20° recommended)
    const inwardDeltaMm = s.shoulderSlotHalfSpacingMm - s.shoulderBarHalfSpacingMm;
    const totalConvergenceDeg = (2 * Math.atan2(inwardDeltaMm, spanFromFaceMm) * 180) / Math.PI;
    expect(totalConvergenceDeg).toBeGreaterThanOrEqual(10);
    expect(totalConvergenceDeg).toBeLessThanOrEqual(25);
    expect(totalConvergenceDeg).toBeCloseTo(20.1, 1);
  });

  it('aligns tunnel/sill lap eyebolts collinearly through seat hip slots within 45°–60° and >=40 cm² × 3 mm plates', () => {
    const s = ESCORT_HARNESS_ANCHOR_SPEC;
    const anchorX = s.driverSeatBaseX + s.lapAnchorOffsetX;
    const anchorZ = s.lapAnchorHeightAboveFloorMm;
    const hipX = s.driverSeatBaseX + s.lapHipSlotOffsetX;
    const hipZ = s.seatBaseAboveFloorMm + s.lapHipSlotHeightAboveSeatBase;
    const buckleX = s.driverSeatBaseX + s.buckleOffsetX;
    const buckleZ = s.seatBaseAboveFloorMm + s.buckleHeightAboveSeatBase;

    const seg1Deg = (Math.atan2(hipZ - anchorZ, hipX - anchorX) * 180) / Math.PI;
    const seg2Deg = (Math.atan2(buckleZ - hipZ, buckleX - hipX) * 180) / Math.PI;

    // Straight, kink-free collinear pull inside 45°–60° FIA/MSUK window
    expect(Math.abs(seg1Deg - seg2Deg)).toBeLessThan(0.5);
    expect(seg1Deg).toBeGreaterThanOrEqual(45);
    expect(seg1Deg).toBeLessThanOrEqual(60);
    expect(seg1Deg).toBeCloseTo(49.8, 1);

    // Backing plates >= 40 cm² and >= 3 mm thick, clearing seat rear crossbar doubler (top z = 63 mm)
    const lapPlateAreaCm2 = (s.lapPlateSizeMm * s.lapPlateSizeMm) / 100;
    expect(lapPlateAreaCm2).toBeGreaterThanOrEqual(40);
    expect(s.lapPlateThickMm).toBeGreaterThanOrEqual(3);
    expect(anchorZ - s.lapPlateSizeMm / 2).toBeGreaterThanOrEqual(63);
  });

  it('anchors twin 6-pt anti-sub crotch straps independently to the floorpan rearward of buckle with >=40 cm² plates', () => {
    const s = ESCORT_HARNESS_ANCHOR_SPEC;
    const anchorX = s.driverSeatBaseX + s.crotchFloorAnchorOffsetX;
    const anchorZ = s.crotchFloorAnchorEyeHeightMm;
    const slotX = s.driverSeatBaseX + s.crotchSlotOffsetX;
    const slotZ = s.seatBaseAboveFloorMm + s.crotchSlotHeightAboveSeatBase;
    const buckleBotX = s.driverSeatBaseX + s.buckleOffsetX + 8;
    const buckleBotZ = s.seatBaseAboveFloorMm + s.buckleHeightAboveSeatBase - 12;

    // Independent of seat crossmembers: plate edge must clear rear & front seat bars completely
    const rearRailFrontEdge = s.seatRearBarX + s.seatCrossbarWidthMm / 2;
    const frontRailRearEdge = s.seatFrontBarX - s.seatCrossbarWidthMm / 2;
    expect(anchorX - s.crotchPlateSizeMm / 2).toBeGreaterThan(rearRailFrontEdge);
    expect(anchorX + s.crotchPlateSizeMm / 2).toBeLessThan(frontRailRearEdge);

    // Angled rearward from both the rotary buckle (10°–20° ideal) and crotch slot (0°–90° FIA rearward)
    const rearwardFromBuckleDeg =
      (Math.atan2(buckleBotX - anchorX, buckleBotZ - anchorZ) * 180) / Math.PI;
    const rearwardFromSlotDeg = (Math.atan2(slotX - anchorX, slotZ - anchorZ) * 180) / Math.PI;
    expect(rearwardFromBuckleDeg).toBeGreaterThanOrEqual(10);
    expect(rearwardFromBuckleDeg).toBeLessThanOrEqual(20);
    expect(rearwardFromSlotDeg).toBeGreaterThan(0);
    expect(rearwardFromSlotDeg).toBeLessThanOrEqual(90);

    // Twin floorpan counterplates >= 40 cm² × >= 3 mm each
    const crotchPlateAreaCm2 = (s.crotchPlateSizeMm * s.crotchPlateSizeMm) / 100;
    expect(crotchPlateAreaCm2).toBeGreaterThanOrEqual(40);
    expect(s.crotchPlateThickMm).toBeGreaterThanOrEqual(3);
  });

  it('passes FIA and MSUK cage harness & independent anchorage checks in calculateCageAssembly', () => {
    const dims = createDefaultEscortDimensions('mm');
    const primary = { ...createDefaultPrimarySpec('mm'), outerDiameter: 45, wallThickness: 2.5, materialId: 'cds-e355' };
    const secondary = { ...createDefaultSecondarySpec('mm'), outerDiameter: 40, wallThickness: 2.0, materialId: 'cds-e355' };
    const built = buildCageGeometryFromTemplate('escort-gr4', dims, primary, secondary, 'mm');

    const res = calculateCageAssembly(
      {
        projectName: 'Escort Harness Compliance Test',
        templateId: 'escort-gr4',
        ruleStandard: 'msuk-ncr-2026',
        dimensions: dims,
        primarySpec: primary,
        secondarySpec: secondary,
        nodes: built.nodes,
        members: built.members,
        stockStickLength: 6000,
        sawKerf: 2,
        weldGap: 1,
      },
      'mm'
    );

    const harnessCheck = res.ruleChecks.find((c) => c.id === 'harness-bar');
    const anchorCheck = res.ruleChecks.find((c) => c.id === 'seat-floorpan-isolation');
    expect(harnessCheck?.status).toBe('pass');
    expect(anchorCheck?.status).toBe('pass');
    expect(anchorCheck?.detail).toContain('never to the seats or seat rails');
  });
});

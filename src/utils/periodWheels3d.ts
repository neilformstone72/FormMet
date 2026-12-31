import * as THREE from 'three';
import type { VehicleWheelDesign } from '../types/engineering';

export interface PeriodWheelMaterialSet {
  lip: THREE.MeshStandardMaterial;
  center: THREE.MeshStandardMaterial;
  machinedFace: THREE.MeshStandardMaterial;
  satinBlack: THREE.MeshStandardMaterial;
  bbsGold: THREE.MeshStandardMaterial;
  lug: THREE.MeshStandardMaterial;
}

export function createPeriodWheelMaterials(
  trackMat: <T extends THREE.Material>(m: T) => T
): PeriodWheelMaterialSet {
  return {
    lip: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.91,
        roughness: 0.17,
      })
    ),
    center: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xbac4d1,
        metalness: 0.78,
        roughness: 0.28,
      })
    ),
    machinedFace: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xedf2f7,
        metalness: 0.93,
        roughness: 0.14,
      })
    ),
    satinBlack: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x181c23,
        metalness: 0.16,
        roughness: 0.54,
      })
    ),
    bbsGold: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc8a44d,
        metalness: 0.84,
        roughness: 0.24,
      })
    ),
    lug: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        metalness: 0.94,
        roughness: 0.15,
      })
    ),
  };
}

/**
 * Authentic period spoke-face dish inset fraction relative to wheel half-width.
 * Revolution 4-spoke & BBS multi-piece sit deepest in the barrel; Ford RS 4-spoke sits flatter.
 */
export function getPeriodWheelDishFactor(wheelDesign: VehicleWheelDesign): number {
  switch (wheelDesign) {
    case 'revolution-4spoke':
      return 0.14;
    case 'bbs-mesh':
      return 0.18;
    case 'rs-4spoke':
      return 0.34;
    case 'minilite':
    default:
      return 0.24;
  }
}

function makeTaperedSpokeGeo(
  rInner: number,
  rOuter: number,
  halfWInner: number,
  halfWOuter: number,
  depthMm: number,
  bevelMm = 2.2
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(rInner, -halfWInner);
  shape.lineTo(rOuter, -halfWOuter);
  shape.lineTo(rOuter, halfWOuter);
  shape.lineTo(rInner, halfWInner);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depthMm,
    bevelEnabled: bevelMm > 0,
    bevelThickness: bevelMm,
    bevelSize: bevelMm,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depthMm * 0.5);
  return geo;
}

export interface BuildPeriodWheelFaceOptions {
  wheelDesign: VehicleWheelDesign;
  wheelRadius: number;
  rimInnerR: number;
  dishFaceZ: number;
  /** +1 when outboard wheel face points toward +Z (right side), -1 when outboard points toward -Z (left side) */
  outSign: 1 | -1;
  mats: PeriodWheelMaterialSet;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
}

/**
 * Builds the authentic period-correct alloy wheel spider, hub flange, center cap, and lug hardware
 * shared identically across both the Cage 3D Viewport and the Solid 3D Showroom.
 */
export function buildPeriodWheelFace(options: BuildPeriodWheelFaceOptions): THREE.Group {
  const { wheelDesign, wheelRadius, rimInnerR, dishFaceZ, outSign, mats, trackGeo } = options;

  const spokeGroup = new THREE.Group();
  spokeGroup.name = `wheel-spokes-${wheelDesign}`;
  spokeGroup.userData.wheelDesign = wheelDesign;

  const lugGeo = trackGeo(new THREE.CylinderGeometry(6.5, 6.5, 16, 6));
  lugGeo.rotateX(Math.PI * 0.5);

  if (wheelDesign === 'rs-4spoke') {
    // Ford RS 4-Spoke (Ronal / Ford Motorsport Escort RS2000 & RS1800):
    // Satin-black recessed spider pockets + 4 broad diamond-cut machined silver flat-face spokes + black RS center cap
    const hubR = wheelRadius * 0.31;

    const discShape = new THREE.Shape();
    discShape.absarc(0, 0, rimInnerR + 1.5, 0, Math.PI * 2, false);
    const winR0 = hubR * 1.18;
    const winR1 = rimInnerR * 0.87;
    for (let w = 0; w < 4; w++) {
      const baseA = (w / 4) * Math.PI * 2 + Math.PI * 0.25;
      const halfAIn = 0.24;
      const halfAOut = 0.28;
      const hole = new THREE.Path();
      hole.moveTo(Math.cos(baseA - halfAIn) * winR0, Math.sin(baseA - halfAIn) * winR0);
      hole.lineTo(Math.cos(baseA - halfAOut) * winR1, Math.sin(baseA - halfAOut) * winR1);
      hole.lineTo(Math.cos(baseA + halfAOut) * winR1, Math.sin(baseA + halfAOut) * winR1);
      hole.lineTo(Math.cos(baseA + halfAIn) * winR0, Math.sin(baseA + halfAIn) * winR0);
      hole.closePath();
      discShape.holes.push(hole);
    }
    const backingGeo = trackGeo(
      new THREE.ExtrudeGeometry(discShape, {
        depth: 12,
        bevelEnabled: false,
      })
    );
    backingGeo.translate(0, 0, -6);
    const backingMesh = new THREE.Mesh(backingGeo, mats.satinBlack);
    backingMesh.position.z = dishFaceZ;
    spokeGroup.add(backingMesh);

    const rsSpokeGeo = trackGeo(
      makeTaperedSpokeGeo(
        hubR * 0.72,
        rimInnerR + 1,
        wheelRadius * 0.145,
        wheelRadius * 0.215,
        14,
        2.5
      )
    );
    const rsRibGeo = trackGeo(
      makeTaperedSpokeGeo(
        hubR * 0.92,
        rimInnerR - 4,
        wheelRadius * 0.11,
        wheelRadius * 0.165,
        4,
        1.2
      )
    );

    for (let s = 0; s < 4; s++) {
      const ang = (s / 4) * Math.PI * 2;
      const spoke = new THREE.Mesh(rsSpokeGeo, mats.machinedFace);
      spoke.position.z = dishFaceZ + outSign * 8;
      spoke.rotation.z = ang;
      spokeGroup.add(spoke);

      const faceHighlight = new THREE.Mesh(rsRibGeo, mats.lip);
      faceHighlight.position.z = dishFaceZ + outSign * 14.5;
      faceHighlight.rotation.z = ang;
      spokeGroup.add(faceHighlight);
    }

    const flangeGeo = trackGeo(new THREE.CylinderGeometry(hubR, hubR * 1.06, 18, 24));
    flangeGeo.rotateX(Math.PI * 0.5);
    const flangeMesh = new THREE.Mesh(flangeGeo, mats.machinedFace);
    flangeMesh.position.z = dishFaceZ + outSign * 8;
    spokeGroup.add(flangeMesh);

    const capGeo = trackGeo(new THREE.CylinderGeometry(hubR * 0.56, hubR * 0.62, 16, 20));
    capGeo.rotateX(Math.PI * 0.5);
    const capMesh = new THREE.Mesh(capGeo, mats.satinBlack);
    capMesh.name = 'wheel-center-cap';
    capMesh.position.z = dishFaceZ + outSign * 17;
    spokeGroup.add(capMesh);

    const capRingGeo = trackGeo(new THREE.TorusGeometry(hubR * 0.57, 2.2, 8, 20));
    const capRing = new THREE.Mesh(capRingGeo, mats.machinedFace);
    capRing.position.z = dishFaceZ + outSign * 24;
    spokeGroup.add(capRing);

    const pcdR = hubR * 0.78;
    for (let l = 0; l < 4; l++) {
      const ang = (l / 4) * Math.PI * 2 + Math.PI * 0.25;
      const lug = new THREE.Mesh(lugGeo, mats.lug);
      lug.position.set(
        Math.cos(ang) * pcdR,
        Math.sin(ang) * pcdR,
        dishFaceZ + outSign * 16
      );
      spokeGroup.add(lug);
    }
  } else if (wheelDesign === 'revolution-4spoke') {
    // Revolution 4-Spoke (1970s British Tarmac Rally):
    // Extra-deep polished lip, 4 sculpted satin-black tapered spokes with bright diamond-cut front strips & machined alloy centre cap
    const hubR = wheelRadius * 0.29;
    const hubGeo = trackGeo(new THREE.CylinderGeometry(hubR, hubR * 1.08, 28, 22));
    hubGeo.rotateX(Math.PI * 0.5);
    const hubMesh = new THREE.Mesh(hubGeo, mats.satinBlack);
    hubMesh.position.z = dishFaceZ + outSign * 6;
    spokeGroup.add(hubMesh);

    const revBlackGeo = trackGeo(
      makeTaperedSpokeGeo(
        hubR * 0.72,
        rimInnerR + 2,
        wheelRadius * 0.135,
        wheelRadius * 0.095,
        22,
        2.4
      )
    );
    const revStripGeo = trackGeo(
      makeTaperedSpokeGeo(
        hubR * 0.78,
        rimInnerR + 1,
        wheelRadius * 0.058,
        wheelRadius * 0.042,
        5,
        1.0
      )
    );

    for (let s = 0; s < 4; s++) {
      const ang = (s / 4) * Math.PI * 2;
      const blkSpoke = new THREE.Mesh(revBlackGeo, mats.satinBlack);
      blkSpoke.position.z = dishFaceZ + outSign * 4;
      blkSpoke.rotation.z = ang;
      spokeGroup.add(blkSpoke);

      const silverFace = new THREE.Mesh(revStripGeo, mats.machinedFace);
      silverFace.position.z = dishFaceZ + outSign * 16.5;
      silverFace.rotation.z = ang;
      spokeGroup.add(silverFace);
    }

    const capGeo = trackGeo(new THREE.CylinderGeometry(hubR * 0.54, hubR * 0.58, 28, 20));
    capGeo.rotateX(Math.PI * 0.5);
    const capMesh = new THREE.Mesh(capGeo, mats.machinedFace);
    capMesh.name = 'wheel-center-cap';
    capMesh.position.z = dishFaceZ + outSign * 22;
    spokeGroup.add(capMesh);

    const pcdR = hubR * 0.76;
    for (let l = 0; l < 4; l++) {
      const ang = (l / 4) * Math.PI * 2 + Math.PI * 0.25;
      const lug = new THREE.Mesh(lugGeo, mats.lug);
      lug.position.set(
        Math.cos(ang) * pcdR,
        Math.sin(ang) * pcdR,
        dishFaceZ + outSign * 21
      );
      spokeGroup.add(lug);
    }
  } else if (wheelDesign === 'bbs-mesh') {
    // BBS Cross-Spoke Multi-Piece Motorsport:
    // Gold basketweave Y-spoke spider + stepped polished lip + 16 stainless rim bolts + hex centre-lock cap
    const hubR = wheelRadius * 0.29;
    const hubGeo = trackGeo(new THREE.CylinderGeometry(hubR, hubR * 1.06, 26, 24));
    hubGeo.rotateX(Math.PI * 0.5);
    const hubMesh = new THREE.Mesh(hubGeo, mats.bbsGold);
    hubMesh.position.z = dishFaceZ + outSign * 8;
    spokeGroup.add(hubMesh);

    const ringGeo = trackGeo(new THREE.TorusGeometry(rimInnerR - 4, 5.5, 8, 32));
    const ringMesh = new THREE.Mesh(ringGeo, mats.bbsGold);
    ringMesh.position.z = dishFaceZ + outSign * 6;
    spokeGroup.add(ringMesh);

    const spokeLen = Math.max(24, rimInnerR - hubR * 0.78);
    const meshSpokeGeo = trackGeo(
      new THREE.BoxGeometry(spokeLen, Math.max(7.5, wheelRadius * 0.052), 14)
    );
    const midR = hubR * 0.8 + spokeLen * 0.5;
    for (let p = 0; p < 8; p++) {
      const baseA = (p / 8) * Math.PI * 2;
      for (const skew of [-1, 1]) {
        const spoke = new THREE.Mesh(meshSpokeGeo, mats.bbsGold);
        const anchorA = baseA + skew * 0.14;
        spoke.position.set(
          Math.cos(anchorA) * midR,
          Math.sin(anchorA) * midR,
          dishFaceZ + outSign * (5 + (skew > 0 ? 1.5 : 0))
        );
        spoke.rotation.z = anchorA + skew * 0.26;
        spokeGroup.add(spoke);
      }
    }

    const boltGeo = trackGeo(new THREE.CylinderGeometry(2.8, 2.8, 7, 6));
    boltGeo.rotateX(Math.PI * 0.5);
    const boltR = rimInnerR - 3;
    for (let b = 0; b < 16; b++) {
      const ang = (b / 16) * Math.PI * 2;
      const bolt = new THREE.Mesh(boltGeo, mats.lug);
      bolt.position.set(
        Math.cos(ang) * boltR,
        Math.sin(ang) * boltR,
        dishFaceZ + outSign * 11.5
      );
      spokeGroup.add(bolt);
    }

    const hexNutGeo = trackGeo(new THREE.CylinderGeometry(hubR * 0.62, hubR * 0.68, 16, 6));
    hexNutGeo.rotateX(Math.PI * 0.5);
    const hexNut = new THREE.Mesh(hexNutGeo, mats.machinedFace);
    hexNut.name = 'wheel-center-cap';
    hexNut.position.z = dishFaceZ + outSign * 22;
    spokeGroup.add(hexNut);

    const emblemGeo = trackGeo(new THREE.CylinderGeometry(hubR * 0.36, hubR * 0.36, 4, 18));
    emblemGeo.rotateX(Math.PI * 0.5);
    const emblem = new THREE.Mesh(emblemGeo, mats.satinBlack);
    emblem.position.z = dishFaceZ + outSign * 29;
    spokeGroup.add(emblem);
  } else {
    // Minilite 8-Spoke (Iconic Works Escort Gr.4 / genuine Minilite cast-alloy):
    // 8 sculpted doubly-curved half-round spokes (convex D-section across spoke width AND
    // gentle outboard crown arch along the radial length from center boss into rim well),
    // stepped cast hub boss, recessed lug pocket ring, center cap & 4 chrome hex lug nuts.
    const hubR = wheelRadius * 0.31;
    const hubGeo = trackGeo(new THREE.CylinderGeometry(hubR * 0.96, hubR * 1.12, 28, 28));
    hubGeo.rotateX(Math.PI * 0.5);
    const hubMesh = new THREE.Mesh(hubGeo, mats.center);
    hubMesh.position.z = dishFaceZ + outSign * 4;
    spokeGroup.add(hubMesh);

    const capGeo = trackGeo(new THREE.CylinderGeometry(hubR * 0.44, hubR * 0.5, 16, 22));
    capGeo.rotateX(Math.PI * 0.5);
    const capMesh = new THREE.Mesh(capGeo, mats.lip);
    capMesh.name = 'wheel-center-cap';
    capMesh.position.z = dishFaceZ + outSign * 19;
    spokeGroup.add(capMesh);

    /**
     * Builds a single authentic cast Minilite spoke oriented radially along +X:
     *  - Curvature Plane 1 (Transverse / Y-Z cross-section): true rounded half-round (D-shaped)
     *    convex front crown transitioning smoothly to a rounded rear rib.
     *  - Curvature Plane 2 (Longitudinal / X-Z radial profile): arches smoothly outboard over
     *    the brake caliper envelope and curves gently back down into the rim barrel seat.
     *  - Exact smooth outward vertex normals and sealed root/tip caps.
     */
    const buildMiniliteHalfRoundSpokeGeo = (): THREE.BufferGeometry => {
      const rStart = hubR * 0.78;
      const rEnd = rimInnerR + 2.5;
      const rSteps = 14; // longitudinal stations along spoke radius
      const cSteps = 18; // circumferential points around closed half-round D-section

      // Spoke taper & crown dimensions scaled strictly to rim radius
      const halfWInner = wheelRadius * 0.112;
      const halfWOuter = wheelRadius * 0.084;
      const archLiftMax = Math.max(8, wheelRadius * 0.068); // radial longitudinal bow outboard
      const frontCrownInner = Math.max(10, wheelRadius * 0.086);
      const frontCrownOuter = Math.max(7.5, wheelRadius * 0.064);
      const rearDepthInner = Math.max(6, wheelRadius * 0.044);
      const rearDepthOuter = Math.max(4.5, wheelRadius * 0.032);

      // Compute closed-ring vertices at each radial station t in [0..1]
      const ringSize = cSteps + 1; // wrap seam duplicated cleanly for smooth UVs/indexing
      const positions: number[] = [];
      const indices: number[] = [];

      const stationSpineZ = (t: number): number => {
        // Authentic Minilite radial profile: rises smoothly outboard from hub boss,
        // peaks around t ≈ 0.36 for caliper clearance, then curves gracefully back into the barrel
        const archBow = Math.sin(Math.pow(t, 0.78) * Math.PI) * archLiftMax;
        const hubToRimSlope = (1 - t) * 4.5 - t * 3.0;
        return outSign * (hubToRimSlope + archBow);
      };

      for (let i = 0; i <= rSteps; i++) {
        const t = i / rSteps;
        const r = rStart + (rEnd - rStart) * t;

        // Subtle flared cast-fillet blend where spoke meets hub boss (t < 0.18) and rim barrel (t > 0.85)
        const rootFlare = 1 + 0.16 * Math.pow(Math.max(0, 1 - t / 0.22), 2);
        const rimFlare = 1 + 0.11 * Math.pow(Math.max(0, (t - 0.82) / 0.18), 2);
        const halfW = (halfWInner + (halfWOuter - halfWInner) * t) * rootFlare * rimFlare;

        // Half-round front crown height (semi-elliptical ~0.78-0.86 of halfW for authentic plump D-section)
        const crownH =
          (frontCrownInner + (frontCrownOuter - frontCrownInner) * t) *
          (1 - 0.12 * Math.pow(t, 2));
        const backH = rearDepthInner + (rearDepthOuter - rearDepthInner) * t;
        const zCenter = stationSpineZ(t);

        for (let j = 0; j <= cSteps; j++) {
          // theta in [0, 2*PI]: [0..PI] is the outboard half-round dome, [PI..2*PI] is the softly rounded back
          const theta = (j / cSteps) * Math.PI * 2;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);

          const y = cosT * halfW;
          const zLocal =
            sinT >= 0
              ? outSign * Math.pow(sinT, 0.92) * crownH // plump half-round convex front face
              : -outSign * Math.pow(-sinT, 0.85) * backH; // smooth rounded rear cast rib

          positions.push(r, y, zCenter + zLocal);
        }
      }

      // Connect radial rings with consistent outward triangle winding
      for (let i = 0; i < rSteps; i++) {
        for (let j = 0; j < cSteps; j++) {
          const i00 = i * ringSize + j;
          const i01 = i * ringSize + (j + 1);
          const i10 = (i + 1) * ringSize + j;
          const i11 = (i + 1) * ringSize + (j + 1);
          if (outSign > 0) {
            indices.push(i00, i10, i11, i00, i11, i01);
          } else {
            indices.push(i00, i11, i10, i00, i01, i11);
          }
        }
      }

      // Seal root & rim-seat end caps cleanly
      const rootCenterIdx = positions.length / 3;
      positions.push(rStart, 0, stationSpineZ(0));
      const tipCenterIdx = positions.length / 3;
      positions.push(rEnd, 0, stationSpineZ(1));
      const tipOffset = rSteps * ringSize;
      for (let j = 0; j < cSteps; j++) {
        if (outSign > 0) {
          indices.push(rootCenterIdx, j + 1, j);
          indices.push(tipCenterIdx, tipOffset + j, tipOffset + j + 1);
        } else {
          indices.push(rootCenterIdx, j, j + 1);
          indices.push(tipCenterIdx, tipOffset + j + 1, tipOffset + j);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    const miniSpokeGeo = trackGeo(buildMiniliteHalfRoundSpokeGeo());
    for (let s = 0; s < 8; s++) {
      const ang = (s / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(miniSpokeGeo, mats.center);
      spoke.name = `minilite-spoke-${s}`;
      spoke.position.z = dishFaceZ + outSign * 4;
      spoke.rotation.z = ang;
      spoke.castShadow = true;
      spoke.receiveShadow = true;
      spokeGroup.add(spoke);
    }

    const pcdR = hubR * 0.72;
    for (let l = 0; l < 4; l++) {
      const ang = (l / 4) * Math.PI * 2 + Math.PI * 0.25;
      const lug = new THREE.Mesh(lugGeo, mats.lug);
      lug.position.set(
        Math.cos(ang) * pcdR,
        Math.sin(ang) * pcdR,
        dishFaceZ + outSign * 20
      );
      spokeGroup.add(lug);
    }
  }

  return spokeGroup;
}

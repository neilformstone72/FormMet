import React from 'react';

export const CLEVER_TECHNIQUE_DIAGRAM_IDS: readonly string[] = [
  'kerf-bend-plate',
  'angle-iron-vise-folder',
  'bump-forming-radii',
  'sandbag-hardwood-buck',
  'hammerform-tucking-fork',
  'socket-bolt-dimple-flare',
  'paper-wrap-indexing',
  'sand-pack-tube-bending',
  'pie-cut-exhaust-elbows',
  'angle-iron-tube-phasing',
  'wrap-template-hand-notching',
  'thermal-shrink-fit',
  'drill-press-file-lathe',
  'masking-tape-rubbing-transfer',
  'concentric-pilot-enlargement',
  'float-glass-surface-lapping',
  'copper-chill-bar-backing',
  'pre-bow-distortion-control',
  'mdf-threaded-rod-jig',
  'foil-dam-back-purge',
  'string-box-caster-sweep',
  'diagonal-square-water-level',
  'plumb-bob-floor-datum',
] as const;

interface CleverTechniqueDiagramProps {
  techniqueId: string;
  className?: string;
  compact?: boolean;
}

/**
 * Precision technical blueprint SVG schematics for all 23 Clever Shop Techniques.
 * Uses a unified 400×190 engineering viewBox with clean dimension arrows, cross-hatching,
 * and workshop callouts so every diagram stays razor-sharp on screen and in print.
 */
export const CleverTechniqueDiagram: React.FC<CleverTechniqueDiagramProps> = ({
  techniqueId,
  className = '',
  compact = false,
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 400 190"
      role="img"
      aria-label={`Technical workshop illustration for ${techniqueId}`}
      className={`w-full h-auto block select-none ${className}`}
    >
      <defs>
        <pattern id="ct-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path
            d="M 20 0 L 0 0 0 20"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="0.6"
          />
        </pattern>
        <pattern
          id="ct-hatch"
          width="6"
          height="6"
          patternTransform="rotate(45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke="#94a3b8" strokeWidth="1.2" />
        </pattern>
        <pattern
          id="ct-copper"
          width="6"
          height="6"
          patternTransform="rotate(-45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke="#c2410c" strokeWidth="1" strokeOpacity="0.45" />
        </pattern>
        <marker
          id="ct-arrow-blue"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="5.5"
          markerHeight="5.5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#2563eb" />
        </marker>
        <marker
          id="ct-arrow-red"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="5.5"
          markerHeight="5.5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#dc2626" />
        </marker>
        <marker
          id="ct-arrow-slate"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#475569" />
        </marker>
        <marker
          id="ct-arrow-emerald"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="5.5"
          markerHeight="5.5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#059669" />
        </marker>
      </defs>

      {/* Clean blueprint drafting paper background */}
      <rect x="0" y="0" width="400" height="190" rx="6" fill="#f8fafc" />
      <rect x="0" y="0" width="400" height="190" rx="6" fill="url(#ct-grid)" opacity={compact ? 0.6 : 0.85} />
      <rect x="0.75" y="0.75" width="398.5" height="188.5" rx="6" fill="none" stroke="#cbd5e1" strokeWidth="1" />

      {renderSchematic(techniqueId)}
    </svg>
  );
};

function renderSchematic(id: string): React.ReactNode {
  switch (id) {
    // 1. KERF-BEND PLATE
    case 'kerf-bend-plate':
      return (
        <g>
          {/* Left: Flat slotted plate */}
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            1. SLIT ALONG BEND LINE
          </text>
          <rect x="18" y="34" width="185" height="106" rx="2" fill="#e2e8f0" stroke="#334155" strokeWidth="1.5" />
          {/* Scribed centerline */}
          <line x1="12" y1="87" x2="209" y2="87" stroke="#2563eb" strokeWidth="1" strokeDasharray="4 3" />
          {/* 4 cut through-slots (red) */}
          {[32, 74, 116, 158].map((x, i) => (
            <rect key={i} x={x} y="84" width="28" height="6" rx="1" fill="#dc2626" />
          ))}
          {/* Dimension: slot length s */}
          <line x1="32" y1="72" x2="60" y2="72" stroke="#dc2626" strokeWidth="1" markerStart="url(#ct-arrow-red)" markerEnd="url(#ct-arrow-red)" />
          <text x="46" y="67" fontSize="8.5" fontWeight="700" fill="#dc2626" textAnchor="middle" fontFamily="monospace">Slot s</text>
          {/* Dimension: bridge b */}
          <line x1="60" y1="104" x2="74" y2="104" stroke="#0f172a" strokeWidth="1" markerStart="url(#ct-arrow-slate)" markerEnd="url(#ct-arrow-slate)" />
          <text x="67" y="117" fontSize="8" fontWeight="700" fill="#0f172a" textAnchor="middle" fontFamily="monospace">Bridge b ≥ T</text>
          <text x="110" y="155" fontSize="8.5" fill="#475569" textAnchor="middle" fontFamily="monospace">
            Intact bridges hinge cleanly
          </text>

          {/* Transition arrow */}
          <line x1="216" y1="87" x2="244" y2="87" stroke="#2563eb" strokeWidth="2" markerEnd="url(#ct-arrow-blue)" />

          {/* Right: Folded 90° + weld fill */}
          <text x="255" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            2. FOLD &amp; WELD-BACK
          </text>
          {/* Folded plate profile */}
          <path
            d="M 275 44 L 275 130 L 368 130 L 368 118 L 287 118 L 287 44 Z"
            fill="#cbd5e1"
            stroke="#334155"
            strokeWidth="1.5"
          />
          {/* Weld fill bead on outside corner */}
          <path d="M 269 124 Q 268 136 281 136 L 275 130 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="1.2" />
          {/* Fold direction arc */}
          <path d="M 332 62 A 42 42 0 0 0 296 44" fill="none" stroke="#2563eb" strokeWidth="1.6" markerEnd="url(#ct-arrow-blue)" />
          <text x="336" y="70" fontSize="8.5" fontWeight="700" fill="#2563eb" fontFamily="monospace">Hand Fold</text>
          {/* Weld callout */}
          <line x1="274" y1="134" x2="294" y2="154" stroke="#b45309" strokeWidth="1" />
          <text x="298" y="158" fontSize="8.5" fontWeight="700" fill="#b45309" fontFamily="monospace">Full-Pen Weld Fill</text>
          <text x="298" y="170" fontSize="8" fill="#475569" fontFamily="monospace">Grind flush after cooling</text>
        </g>
      );

    // 2. ANGLE-IRON VISE FOLDER
    case 'angle-iron-vise-folder':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            CROSS-SECTION: TWIN 50×50×6 ANGLE-IRON BENCH FOLDER
          </text>
          {/* Workbench top */}
          <rect x="20" y="140" width="215" height="24" fill="url(#ct-hatch)" stroke="#475569" strokeWidth="1.2" />
          <text x="30" y="156" fontSize="8.5" fontWeight="700" fill="#334155" fontFamily="monospace">WORKBENCH EDGE</text>

          {/* Lower angle iron */}
          <path d="M 105 140 L 222 140 L 222 108 L 210 108 L 210 128 L 105 128 Z" fill="#64748b" stroke="#0f172a" strokeWidth="1.3" />
          {/* Upper angle iron (with dressed radius on right heel) */}
          <path d="M 105 94 L 218 94 Q 222 94 222 98 L 222 103 L 117 103 L 117 56 L 105 56 Z" fill="#475569" stroke="#0f172a" strokeWidth="1.3" />

          {/* Heavy G-clamp frame */}
          <path d="M 142 52 L 142 36 L 68 36 L 68 176 L 142 176 L 142 164" fill="none" stroke="#dc2626" strokeWidth="4" strokeLinejoin="round" />
          <line x1="142" y1="52" x2="142" y2="94" stroke="#94a3b8" strokeWidth="3.5" />
          <rect x="133" y="88" width="18" height="5" fill="#334155" />
          <text x="58" y="85" fontSize="8.5" fontWeight="700" fill="#dc2626" textAnchor="end" fontFamily="monospace">G-Clamp</text>

          {/* Sheet metal being folded */}
          <path d="M 122 105.5 L 222 105.5 L 298 52" fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {/* Original flat ghost position */}
          <line x1="222" y1="105.5" x2="320" y2="105.5" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />

          {/* Hardwood lifting block */}
          <polygon points="242,95 292,60 301,73 251,108" fill="#fef3c7" stroke="#d97706" strokeWidth="1.3" />
          <text x="275" y="135" fontSize="8.5" fontWeight="700" fill="#b45309" fontFamily="monospace">Hardwood Lift Block</text>
          <text x="275" y="147" fontSize="8" fill="#475569" fontFamily="monospace">(even lift along full length)</text>

          {/* Lift motion arrow */}
          <path d="M 326 102 A 95 95 0 0 0 308 54" fill="none" stroke="#059669" strokeWidth="2" markerEnd="url(#ct-arrow-emerald)" />
          <text x="332" y="80" fontSize="8.5" fontWeight="700" fill="#059669" fontFamily="monospace">Lift 15° steps</text>

          {/* Dressed radius callout */}
          <circle cx="222" cy="100" r="5" fill="none" stroke="#f59e0b" strokeWidth="1.4" />
          <line x1="222" y1="95" x2="232" y2="40" stroke="#b45309" strokeWidth="1" />
          <text x="236" y="42" fontSize="8.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">File edge to R_min</text>
        </g>
      );

    // 3. BUMP-FORMING RADII
    case 'bump-forming-radii':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            STEP-BENDING: EVEN HIT PITCH → SMOOTH ARC
          </text>
          {/* Left: Flat blank with hit marks */}
          <rect x="18" y="42" width="136" height="44" fill="#e2e8f0" stroke="#334155" strokeWidth="1.4" />
          {[32, 50, 68, 86, 104, 122, 140].map((x, idx) => (
            <line key={idx} x1={x} y1="42" x2={x} y2="86" stroke="#2563eb" strokeWidth="1.1" strokeDasharray="3 2" />
          ))}
          <line x1="32" y1="33" x2="50" y2="33" stroke="#2563eb" strokeWidth="1" markerStart="url(#ct-arrow-blue)" markerEnd="url(#ct-arrow-blue)" />
          <text x="41" y="29" fontSize="8" fontWeight="700" fill="#2563eb" textAnchor="middle" fontFamily="monospace">p_flat</text>
          <text x="86" y="100" fontSize="8" fill="#475569" textAnchor="middle" fontFamily="monospace">Scribe N equal pitch marks</text>

          {/* Bottom-left: V-die + punch closeup */}
          <polygon points="62,114 78,114 70,132" fill="#475569" stroke="#0f172a" strokeWidth="1.2" />
          <path d="M 38 140 L 58 140 L 70 156 L 82 140 L 102 140 L 102 170 L 38 170 Z" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.2" />
          <path d="M 36 135 L 70 142 L 104 135" fill="none" stroke="#2563eb" strokeWidth="2.5" />
          <text x="112" y="146" fontSize="8" fontWeight="700" fill="#0f172a" fontFamily="monospace">Shallow Δθ</text>
          <text x="112" y="158" fontSize="8" fill="#475569" fontFamily="monospace">per hit</text>

          {/* Right: Formed multi-facet arc & sagitta */}
          <path
            d="M 218 158 L 218 134 L 224 111 L 236 90 L 254 73 L 276 61 L 300 56 L 325 56"
            fill="none"
            stroke="#0f172a"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Ideal smooth circle dashed inside */}
          <path d="M 218 158 A 102 102 0 0 1 320 56" fill="none" stroke="#059669" strokeWidth="1.3" strokeDasharray="4 3" />
          {/* Radius vector */}
          <line x1="320" y1="158" x2="254" y2="73" stroke="#2563eb" strokeWidth="1.2" markerEnd="url(#ct-arrow-blue)" />
          <circle cx="320" cy="158" r="2.5" fill="#2563eb" />
          <text x="294" y="128" fontSize="9" fontWeight="700" fill="#2563eb" fontFamily="monospace">R_i</text>
          <text x="328" y="75" fontSize="8.5" fontWeight="700" fill="#059669" fontFamily="monospace">True Circle</text>
          <text x="328" y="88" fontSize="8" fill="#475569" fontFamily="monospace">Sagitta h_o &lt; 0.25 mm</text>
          <text x="328" y="100" fontSize="8" fill="#475569" fontFamily="monospace">looks slip-rolled!</text>
        </g>
      );

    // 4. SANDBAG + HARDWOOD BUCK
    case 'sandbag-hardwood-buck':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            1. STRETCH ON SHOTBAG  →  2. CHECK BUCK  →  3. PLANISH
          </text>
          {/* Leather shotbag */}
          <ellipse cx="95" cy="142" rx="68" ry="22" fill="#d97706" fillOpacity="0.28" stroke="#92400e" strokeWidth="1.6" />
          <text x="95" y="148" fontSize="8.5" fontWeight="700" fill="#92400e" textAnchor="middle" fontFamily="monospace">LEATHER SHOTBAG</text>

          {/* Curved sheet panel */}
          <path d="M 28 118 Q 95 142 162 118" fill="none" stroke="#2563eb" strokeWidth="3.5" strokeLinecap="round" />

          {/* Domed bossing mallet striking */}
          <rect x="78" y="64" width="34" height="22" rx="10" fill="#fef3c7" stroke="#92400e" strokeWidth="1.4" />
          <line x1="112" y1="75" x2="174" y2="60" stroke="#78350f" strokeWidth="5" strokeLinecap="round" />
          <line x1="95" y1="90" x2="95" y2="118" stroke="#dc2626" strokeWidth="1.8" markerEnd="url(#ct-arrow-red)" />
          <text x="95" y="54" fontSize="8.5" fontWeight="700" fill="#dc2626" textAnchor="middle" fontFamily="monospace">Concentric Rings</text>

          {/* Right: Station buck contour check */}
          <path d="M 225 148 L 225 96 Q 300 58 375 96 L 375 148 Z" fill="#fef3c7" stroke="#b45309" strokeWidth="1.4" />
          <path d="M 225 92 Q 300 54 375 92" fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
          <text x="300" y="122" fontSize="9" fontWeight="700" fill="#92400e" textAnchor="middle" fontFamily="monospace">MDF STATION BUCK</text>
          <text x="300" y="136" fontSize="8" fill="#475569" textAnchor="middle" fontFamily="monospace">Offer up often · Planish on dolly</text>
          {/* Crown check arrow */}
          <line x1="300" y1="40" x2="300" y2="68" stroke="#059669" strokeWidth="1.5" markerEnd="url(#ct-arrow-emerald)" />
          <text x="300" y="36" fontSize="8" fontWeight="700" fill="#059669" textAnchor="middle" fontFamily="monospace">Check High/Low Spots</text>
        </g>
      );

    // 5. HAMMERFORM + TUCKING FORK
    case 'hammerform-tucking-fork':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            CONVEX FLANGE SHRINKING: HAMMERFORM + TUCKING FORK
          </text>
          {/* Left: Curved MDF form block */}
          <path d="M 24 148 L 24 72 Q 112 42 195 92 L 195 148 Z" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
          <text x="108" y="120" fontSize="8.5" fontWeight="700" fill="#92400e" textAnchor="middle" fontFamily="monospace">MDF / STEEL FORM BLOCK</text>
          {/* Locating dowel pins */}
          <circle cx="62" cy="100" r="5" fill="#64748b" stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="152" cy="100" r="5" fill="#64748b" stroke="#0f172a" strokeWidth="1.2" />
          {/* Curved sheet flange with controlled tucks along top edge */}
          <path
            d="M 24 68 Q 52 57 74 56 L 82 44 L 90 55 Q 114 54 132 59 L 142 47 L 148 64 Q 172 73 195 88"
            fill="none"
            stroke="#2563eb"
            strokeWidth="2.8"
          />
          <text x="82" y="37" fontSize="8" fontWeight="700" fill="#dc2626" textAnchor="middle" fontFamily="monospace">Tuck Pleats</text>

          {/* Right: Tucking fork & collapse direction */}
          <rect x="236" y="40" width="144" height="58" rx="4" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
          <text x="308" y="54" fontSize="8.5" fontWeight="700" fill="#0f172a" textAnchor="middle" fontFamily="monospace">DIY TUCKING FORK</text>
          {/* Two welded prongs */}
          <path d="M 254 72 L 308 72 M 308 66 L 352 66 M 308 78 L 352 78" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
          <text x="330" y="91" fontSize="7.5" fill="#475569" textAnchor="middle" fontFamily="monospace">4–6 mm gap</text>

          {/* Collapse tuck diagram */}
          <rect x="236" y="108" width="144" height="62" rx="4" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
          <path d="M 252 152 L 284 152 Q 298 124 312 152 L 344 152" fill="none" stroke="#2563eb" strokeWidth="2.4" />
          <line x1="298" y1="118" x2="298" y2="136" stroke="#dc2626" strokeWidth="1.8" markerEnd="url(#ct-arrow-red)" />
          <line x1="274" y1="142" x2="288" y2="142" stroke="#059669" strokeWidth="1.5" markerEnd="url(#ct-arrow-emerald)" />
          <line x1="322" y1="142" x2="308" y2="142" stroke="#059669" strokeWidth="1.5" markerEnd="url(#ct-arrow-emerald)" />
          <text x="308" y="164" fontSize="7.5" fontWeight="700" fill="#0f172a" textAnchor="middle" fontFamily="monospace">Work heel → edge to thicken</text>
        </g>
      );

    // 6. SOCKET + BOLT DIMPLE FLARE
    case 'socket-bolt-dimple-flare':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            DRAW-BOLT &amp; SOCKET DIMPLE DIE (NO HYDRAULIC PRESS)
          </text>
          {/* Sheet panel horizontal with flared cone */}
          <path d="M 35 104 L 146 104 L 160 120 M 240 120 L 254 104 L 365 104" fill="none" stroke="#2563eb" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />

          {/* Male chamfered socket (upper) */}
          <path d="M 164 62 L 236 62 L 236 96 L 222 114 L 178 114 L 164 96 Z" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.4" />
          <text x="250" y="76" fontSize="8.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">Male Chamfered Socket</text>

          {/* Female receiver socket (lower) */}
          <path d="M 142 108 L 162 108 L 162 146 L 238 146 L 238 108 L 258 108 L 258 158 L 142 158 Z" fill="#64748b" stroke="#0f172a" strokeWidth="1.4" />
          <text x="266" y="138" fontSize="8.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">Receiver Socket</text>

          {/* High-tensile Grade 10.9 Bolt + thrust washers */}
          <rect x="193" y="42" width="14" height="128" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.3" />
          <rect x="180" y="34" width="40" height="11" rx="2" fill="#334155" />
          <rect x="174" y="55" width="52" height="6" fill="#f59e0b" stroke="#92400e" strokeWidth="1" />
          <rect x="174" y="159" width="52" height="6" fill="#f59e0b" stroke="#92400e" strokeWidth="1" />
          <rect x="182" y="165" width="36" height="11" rx="2" fill="#334155" />

          {/* Callouts */}
          <text x="26" y="50" fontSize="8.5" fontWeight="700" fill="#dc2626" fontFamily="monospace">Grade 10.9/12.9 Bolt</text>
          <text x="26" y="63" fontSize="8" fill="#b45309" fontFamily="monospace">+ Moly-greased</text>
          <text x="26" y="74" fontSize="8" fill="#b45309" fontFamily="monospace">thrust washers</text>
          <line x1="128" y1="58" x2="172" y2="58" stroke="#b45309" strokeWidth="1" markerEnd="url(#ct-arrow-slate)" />
          <text x="26" y="142" fontSize="8" fontWeight="700" fill="#059669" fontFamily="monospace">Deburr &amp; polish</text>
          <text x="26" y="153" fontSize="8" fontWeight="700" fill="#059669" fontFamily="monospace">pilot hole first!</text>
        </g>
      );

    // 7. PAPER-WRAP INDEXING
    case 'paper-wrap-indexing':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            1:1 PAPER WRAP STRIP: C = π·(D + t_paper)
          </text>
          {/* Top strip flat */}
          <rect x="20" y="36" width="188" height="32" fill="#ffffff" stroke="#0f172a" strokeWidth="1.4" />
          <rect x="208" y="36" width="24" height="32" fill="url(#ct-hatch)" stroke="#64748b" strokeWidth="1" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
            const x = 20 + i * 23.5;
            return (
              <g key={i}>
                <line x1={x} y1="36" x2={x} y2="46" stroke="#2563eb" strokeWidth="1.3" />
                <line x1={x} y1="68" x2={x} y2="58" stroke="#2563eb" strokeWidth="1.3" />
              </g>
            );
          })}
          <line x1="208" y1="31" x2="208" y2="73" stroke="#2563eb" strokeWidth="1.4" strokeDasharray="3 2" />
          <text x="114" y="55" fontSize="8.5" fontWeight="700" fill="#0f172a" textAnchor="middle" fontFamily="monospace">N Equal Divisions</text>
          <text x="220" y="80" fontSize="7.5" fill="#475569" textAnchor="middle" fontFamily="monospace">Overlap Tab</text>

          {/* Bottom-left: Tube end view caliper chord check */}
          <circle cx="95" cy="134" r="34" fill="#e2e8f0" stroke="#334155" strokeWidth="1.6" />
          <circle cx="95" cy="134" r="27" fill="#f8fafc" stroke="#64748b" strokeWidth="1" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <circle
                key={deg}
                cx={95 + 34 * Math.cos(rad)}
                cy={134 + 34 * Math.sin(rad)}
                r="2.2"
                fill="#dc2626"
              />
            );
          })}
          {/* Chord check line between 0° and 45° */}
          <line x1="129" y1="134" x2="119" y2="110" stroke="#059669" strokeWidth="1.8" />
          <text x="136" y="122" fontSize="8" fontWeight="700" fill="#059669" fontFamily="monospace">c = D·sin(π/N)</text>
          <text x="136" y="133" fontSize="7.5" fill="#475569" fontFamily="monospace">Caliper verify</text>

          {/* Right: Wrapped tube 3D */}
          <rect x="258" y="64" width="122" height="58" rx="4" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
          <ellipse cx="258" cy="93" rx="10" ry="29" fill="#94a3b8" stroke="#334155" strokeWidth="1.5" />
          <rect x="302" y="64" width="32" height="58" fill="#ffffff" stroke="#2563eb" strokeWidth="1.5" />
          {[72, 82, 93, 104, 114].map((y, i) => (
            <line key={i} x1="302" y1={y} x2="310" y2={y} stroke="#dc2626" strokeWidth="1.4" />
          ))}
          <text x="318" y="142" fontSize="8.5" fontWeight="700" fill="#2563eb" textAnchor="middle" fontFamily="monospace">Wrap &amp; Centre-Punch</text>
          <text x="318" y="155" fontSize="8" fill="#475569" textAnchor="middle" fontFamily="monospace">Project axially w/ angle iron</text>
        </g>
      );

    // 8. SAND PACK TUBE BENDING
    case 'sand-pack-tube-bending':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            KILN-DRIED SAND PACKING + GROOVED FORM BLOCK
          </text>
          {/* Radius Form Block */}
          <path d="M 155 156 L 155 68 A 66 66 0 0 1 221 134 L 221 156 Z" fill="#fef3c7" stroke="#b45309" strokeWidth="1.6" />
          <text x="184" y="138" fontSize="8" fontWeight="700" fill="#92400e" textAnchor="middle" fontFamily="monospace">FORM</text>
          <text x="184" y="149" fontSize="8" fontWeight="700" fill="#92400e" textAnchor="middle" fontFamily="monospace">BLOCK</text>

          {/* Curved sand-packed tube */}
          <path
            d="M 48 56 L 155 56 A 78 78 0 0 1 233 134 L 233 162"
            fill="none"
            stroke="#334155"
            strokeWidth="20"
            strokeLinecap="butt"
          />
          <path
            d="M 48 56 L 155 56 A 78 78 0 0 1 233 134 L 233 162"
            fill="none"
            stroke="#fde68a"
            strokeWidth="14"
            strokeLinecap="butt"
          />
          {/* Dotted sand texture */}
          <path
            d="M 52 56 L 155 56 A 78 78 0 0 1 233 134 L 233 158"
            fill="none"
            stroke="#b45309"
            strokeWidth="6"
            strokeDasharray="1.5 5"
          />

          {/* Tapered wood plugs */}
          <polygon points="34,47 52,49 52,63 34,65" fill="#92400e" stroke="#451a03" strokeWidth="1.2" />
          <polygon points="224,158 242,158 240,174 226,174" fill="#92400e" stroke="#451a03" strokeWidth="1.2" />

          {/* Callouts */}
          <text x="38" y="92" fontSize="8.5" fontWeight="700" fill="#92400e" fontFamily="monospace">Vented Wood Plug</text>
          <line x1="44" y1="82" x2="44" y2="66" stroke="#92400e" strokeWidth="1" markerEnd="url(#ct-arrow-slate)" />

          <rect x="262" y="42" width="124" height="82" rx="4" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
          <text x="324" y="57" fontSize="8.5" fontWeight="700" fill="#dc2626" textAnchor="middle" fontFamily="monospace">CRITICAL SAFETY</text>
          <text x="270" y="73" fontSize="8" fill="#0f172a" fontFamily="monospace">• 100% BONE-DRY sand</text>
          <text x="270" y="86" fontSize="8" fill="#0f172a" fontFamily="monospace">• Vibrate w/ sander</text>
          <text x="270" y="99" fontSize="8" fill="#0f172a" fontFamily="monospace">• Never weld-seal ends</text>
          <text x="270" y="112" fontSize="8" fill="#dc2626" fontFamily="monospace">(steam pressure hazard!)</text>
        </g>
      );

    // 9. PIE-CUT EXHAUST ELBOWS
    case 'pie-cut-exhaust-elbows':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            1. MITER AT ±α/2 &amp; FLIP 180°  →  2. TIG TACK ELBOW
          </text>
          {/* Left: Straight tube with alternating miter cuts */}
          <rect x="20" y="64" width="166" height="44" fill="#e2e8f0" stroke="#334155" strokeWidth="1.5" />
          {/* Index line along top */}
          <line x1="20" y1="74" x2="186" y2="74" stroke="#2563eb" strokeWidth="1.2" strokeDasharray="4 2" />
          {/* Alternating angled saw cuts */}
          <line x1="48" y1="64" x2="58" y2="108" stroke="#dc2626" strokeWidth="1.6" />
          <line x1="88" y1="64" x2="78" y2="108" stroke="#dc2626" strokeWidth="1.6" />
          <line x1="112" y1="64" x2="122" y2="108" stroke="#dc2626" strokeWidth="1.6" />
          <line x1="152" y1="64" x2="142" y2="108" stroke="#dc2626" strokeWidth="1.6" />
          <text x="68" y="124" fontSize="8.5" fontWeight="700" fill="#dc2626" textAnchor="middle" fontFamily="monospace">7.5° saw angle</text>
          <text x="132" y="124" fontSize="8.5" fontWeight="700" fill="#2563eb" textAnchor="middle" fontFamily="monospace">Flip 180°/cut</text>
          <text x="103" y="54" fontSize="8" fill="#475569" textAnchor="middle" fontFamily="monospace">Axial Index Line (Planar Reference)</text>

          {/* Transition arrow */}
          <line x1="198" y1="86" x2="226" y2="86" stroke="#2563eb" strokeWidth="2" markerEnd="url(#ct-arrow-blue)" />

          {/* Right: 6-slice 90° pie-cut elbow */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a1 = (i * 15 * Math.PI) / 180;
            const a2 = ((i + 1) * 15 * Math.PI) / 180;
            const cx = 345;
            const cy = 158;
            const rIn = 44;
            const rOut = 92;
            const p1 = `${(cx - rOut * Math.cos(a1)).toFixed(1)},${(cy - rOut * Math.sin(a1)).toFixed(1)}`;
            const p2 = `${(cx - rOut * Math.cos(a2)).toFixed(1)},${(cy - rOut * Math.sin(a2)).toFixed(1)}`;
            const p3 = `${(cx - rIn * Math.cos(a2)).toFixed(1)},${(cy - rIn * Math.sin(a2)).toFixed(1)}`;
            const p4 = `${(cx - rIn * Math.cos(a1)).toFixed(1)},${(cy - rIn * Math.sin(a1)).toFixed(1)}`;
            return (
              <polygon
                key={i}
                points={`${p1} ${p2} ${p3} ${p4}`}
                fill={i % 2 === 0 ? '#cbd5e1' : '#e2e8f0'}
                stroke="#0f172a"
                strokeWidth="1.3"
              />
            );
          })}
          <text x="348" y="176" fontSize="8.5" fontWeight="700" fill="#059669" textAnchor="middle" fontFamily="monospace">
            6 × 15° = Tight 90° Elbow
          </text>
        </g>
      );

    // 10. ANGLE IRON + DIGITAL CUBE TUBE PHASING
    case 'angle-iron-tube-phasing':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            DIGITAL ANGLE CUBE + HOSE-CLAMP TAB 3D TUBE PHASING
          </text>
          {/* Left: Tube end view rotated in plane */}
          <circle cx="96" cy="112" r="24" fill="#cbd5e1" stroke="#334155" strokeWidth="1.8" />
          <circle cx="96" cy="112" r="17" fill="#f8fafc" stroke="#64748b" strokeWidth="1" />
          {/* Previous bend leg extending at 45° */}
          <line x1="96" y1="112" x2="156" y2="52" stroke="#94a3b8" strokeWidth="10" strokeLinecap="round" opacity="0.55" />
          <line x1="96" y1="112" x2="156" y2="52" stroke="#2563eb" strokeWidth="1.5" strokeDasharray="4 2" />
          {/* Vertical 0° reference */}
          <line x1="96" y1="112" x2="96" y2="38" stroke="#64748b" strokeWidth="1.1" strokeDasharray="3 3" />
          {/* Rotation arc */}
          <path d="M 96 64 A 48 48 0 0 1 130 78" fill="none" stroke="#dc2626" strokeWidth="1.8" markerEnd="url(#ct-arrow-red)" />
          <text x="122" y="54" fontSize="9" fontWeight="700" fill="#dc2626" fontFamily="monospace">45.0°</text>

          {/* Angle iron V-block cradle under tube */}
          <path d="M 62 126 L 96 156 L 130 126 L 122 120 L 96 144 L 70 120 Z" fill="#475569" stroke="#0f172a" strokeWidth="1.2" />
          <text x="96" y="174" fontSize="8" fontWeight="700" fill="#334155" textAnchor="middle" fontFamily="monospace">Angle-Iron V-Cradle</text>

          {/* Right: Side view with hose-clamp steel tab + magnetic digital angle cube */}
          <rect x="218" y="106" width="160" height="28" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
          {/* Worm-drive hose clamp strap */}
          <rect x="276" y="103" width="10" height="34" rx="1" fill="#f59e0b" stroke="#92400e" strokeWidth="1.1" />
          {/* Steel flat tab for non-magnetic alloy */}
          <rect x="260" y="99" width="44" height="5" fill="#475569" />
          {/* Magnetic digital angle cube */}
          <rect x="263" y="56" width="38" height="42" rx="4" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
          <rect x="268" y="64" width="28" height="16" rx="2" fill="#86efac" />
          <text x="282" y="75" fontSize="8.5" fontWeight="700" fill="#064e3b" textAnchor="middle" fontFamily="monospace">45.0°</text>
          <text x="282" y="92" fontSize="6.5" fill="#94a3b8" textAnchor="middle" fontFamily="monospace">ZERO</text>

          <text x="312" y="66" fontSize="8" fontWeight="700" fill="#0f172a" fontFamily="monospace">Magnetic Cube</text>
          <text x="312" y="79" fontSize="7.5" fill="#475569" fontFamily="monospace">Zero on Die #1</text>
          <text x="312" y="98" fontSize="7.5" fill="#b45309" fontFamily="monospace">Hose-clamp tab</text>
          <text x="312" y="108" fontSize="7.5" fill="#b45309" fontFamily="monospace">(for SS / Alu)</text>
        </g>
      );

    // 11. WRAP TEMPLATE HAND NOTCHING
    case 'wrap-template-hand-notching':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            1:1 FISHMOUTH SADDLE WRAP → ZERO-GAP HAND COPE
          </text>
          {/* Left: Flat saddle wrap curve */}
          <rect x="18" y="38" width="136" height="86" fill="#ffffff" stroke="#334155" strokeWidth="1.3" />
          <path
            d="M 18 76 C 40 76, 46 48, 52 48 C 58 48, 64 76, 86 76 C 108 76, 114 48, 120 48 C 126 48, 132 76, 154 76"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.2"
          />
          <text x="86" y="108" fontSize="8" fontWeight="700" fill="#dc2626" textAnchor="middle" fontFamily="monospace">Cut / Trace Saddle Curve</text>
          <text x="86" y="140" fontSize="8" fill="#475569" textAnchor="middle" fontFamily="monospace">Print 1:1 from Joint Tab</text>

          {/* Arrow */}
          <line x1="166" y1="88" x2="196" y2="88" stroke="#2563eb" strokeWidth="2" markerEnd="url(#ct-arrow-blue)" />

          {/* Right: Coped branch tube seated tightly on main tube */}
          {/* Main horizontal host tube */}
          <rect x="210" y="114" width="172" height="44" rx="4" fill="#cbd5e1" stroke="#334155" strokeWidth="1.6" />
          <line x1="210" y1="136" x2="382" y2="136" stroke="#64748b" strokeWidth="1" strokeDasharray="5 3" />
          {/* Branch tube at 60° with fishmouth saddle hugging main tube */}
          <path
            d="M 276 34 L 312 34 L 336 122 Q 316 108 298 122 Z"
            fill="#93c5fd"
            fillOpacity="0.6"
            stroke="#1d4ed8"
            strokeWidth="1.8"
          />
          {/* Highlighted zero-gap saddle weld line */}
          <path d="M 298 122 Q 316 108 336 122" fill="none" stroke="#dc2626" strokeWidth="2.5" />
          <text x="296" y="174" fontSize="8.5" fontWeight="700" fill="#059669" textAnchor="middle" fontFamily="monospace">
            Back-bevel inner wall on acute cuts
          </text>
        </g>
      );

    // 12. THERMAL SHRINK-FIT
    case 'thermal-shrink-fit':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            OVEN HOUSING (+ΔD_h) + FREEZER BEARING (−ΔD_s) = SLIP FIT
          </text>
          {/* Left: Heated outer housing expanding */}
          <rect x="24" y="42" width="102" height="102" rx="8" fill="#fee2e2" stroke="#dc2626" strokeWidth="1.6" />
          <circle cx="75" cy="93" r="28" fill="#f8fafc" stroke="#dc2626" strokeWidth="1.8" />
          {/* Outward expansion arrows */}
          <line x1="75" y1="68" x2="75" y2="54" stroke="#dc2626" strokeWidth="1.5" markerEnd="url(#ct-arrow-red)" />
          <line x1="75" y1="118" x2="75" y2="132" stroke="#dc2626" strokeWidth="1.5" markerEnd="url(#ct-arrow-red)" />
          <line x1="50" y1="93" x2="36" y2="93" stroke="#dc2626" strokeWidth="1.5" markerEnd="url(#ct-arrow-red)" />
          <line x1="100" y1="93" x2="114" y2="93" stroke="#dc2626" strokeWidth="1.5" markerEnd="url(#ct-arrow-red)" />
          <text x="75" y="162" fontSize="8.5" fontWeight="700" fill="#dc2626" textAnchor="middle" fontFamily="monospace">OVEN: 110 °C</text>
          <text x="75" y="174" fontSize="7.5" fill="#475569" textAnchor="middle" fontFamily="monospace">Bore opens +ΔD_h</text>

          {/* Plus sign */}
          <text x="144" y="99" fontSize="18" fontWeight="700" fill="#475569" textAnchor="middle">+</text>

          {/* Middle: Chilled inner bearing/shaft contracting */}
          <circle cx="204" cy="93" r="30" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.8" />
          <circle cx="204" cy="93" r="14" fill="#f8fafc" stroke="#0284c7" strokeWidth="1.2" />
          {/* Inward contraction arrows */}
          <line x1="204" y1="47" x2="204" y2="61" stroke="#2563eb" strokeWidth="1.5" markerEnd="url(#ct-arrow-blue)" />
          <line x1="204" y1="139" x2="204" y2="125" stroke="#2563eb" strokeWidth="1.5" markerEnd="url(#ct-arrow-blue)" />
          <line x1="158" y1="93" x2="172" y2="93" stroke="#2563eb" strokeWidth="1.5" markerEnd="url(#ct-arrow-blue)" />
          <line x1="250" y1="93" x2="236" y2="93" stroke="#2563eb" strokeWidth="1.5" markerEnd="url(#ct-arrow-blue)" />
          <text x="204" y="162" fontSize="8.5" fontWeight="700" fill="#0284c7" textAnchor="middle" fontFamily="monospace">FREEZER: -18 °C</text>
          <text x="204" y="174" fontSize="7.5" fill="#475569" textAnchor="middle" fontFamily="monospace">OD shrinks −ΔD_s</text>

          {/* Equals */}
          <text x="268" y="99" fontSize="18" fontWeight="700" fill="#475569" textAnchor="middle">=</text>

          {/* Right: Clean drop-in assembly */}
          <rect x="292" y="48" width="88" height="90" rx="6" fill="#ecfdf5" stroke="#059669" strokeWidth="1.6" />
          <circle cx="336" cy="93" r="28" fill="#ffffff" stroke="#059669" strokeWidth="1.4" />
          <circle cx="336" cy="93" r="22" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.4" />
          <circle cx="336" cy="93" r="10" fill="#f8fafc" stroke="#0284c7" strokeWidth="1" />
          <text x="336" y="162" fontSize="8.5" fontWeight="700" fill="#059669" textAnchor="middle" fontFamily="monospace">DROP-IN FIT</text>
          <text x="336" y="174" fontSize="7.5" fill="#475569" textAnchor="middle" fontFamily="monospace">Target ≥ 25 µm slip</text>
        </g>
      );

    // 13. DRILL-PRESS FILE LATHE
    case 'drill-press-file-lathe':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            DRILL-PRESS SPIN TURNING (CONCENTRIC ±0.03 mm)
          </text>
          {/* Drill chuck */}
          <rect x="116" y="28" width="44" height="24" rx="2" fill="#475569" stroke="#0f172a" strokeWidth="1.4" />
          <polygon points="122,52 154,52 148,66 128,66" fill="#64748b" stroke="#0f172a" strokeWidth="1.2" />
          {/* Bolt arbor + clamped bushing */}
          <rect x="134" y="66" width="8" height="78" fill="#94a3b8" stroke="#334155" strokeWidth="1" />
          <rect x="122" y="84" width="32" height="44" rx="1" fill="#f59e0b" fillOpacity="0.45" stroke="#92400e" strokeWidth="1.5" />
          {/* Lock nut at bottom */}
          <rect x="128" y="128" width="20" height="9" fill="#334155" />

          {/* Spin arrows */}
          <path d="M 110 74 A 30 9 0 1 0 166 74" fill="none" stroke="#2563eb" strokeWidth="1.6" markerEnd="url(#ct-arrow-blue)" />
          <text x="72" y="72" fontSize="8" fontWeight="700" fill="#2563eb" fontFamily="monospace">800 RPM</text>

          {/* Single-cut mill file held level */}
          <rect x="155" y="101" width="110" height="10" rx="1" fill="url(#ct-hatch)" stroke="#0f172a" strokeWidth="1.4" />
          <rect x="265" y="99" width="48" height="14" rx="6" fill="#d97706" stroke="#78350f" strokeWidth="1.2" />
          <text x="235" y="92" fontSize="8.5" fontWeight="700" fill="#0f172a" textAnchor="middle" fontFamily="monospace">Flat Mill File (Keep Level!)</text>

          {/* Caliper check note */}
          <rect x="202" y="130" width="182" height="44" rx="4" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
          <text x="210" y="145" fontSize="8" fontWeight="700" fill="#059669" fontFamily="monospace">1. Measure top &amp; bottom OD</text>
          <text x="210" y="157" fontSize="8" fill="#475569" fontFamily="monospace">2. Polish last 0.05 mm w/ strip</text>
          <text x="210" y="168" fontSize="7.5" fontWeight="700" fill="#dc2626" fontFamily="monospace">NO gloves · Hold emery loosely</text>
        </g>
      );

    // 14. MASKING-TAPE RUBBING & TRANSFER BOLT
    case 'masking-tape-rubbing-transfer':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            1. MASKING-TAPE RUBBING  |  2. POINTED TRANSFER STUD
          </text>
          {/* Left: Flange with tape strips & rubbed hole rings */}
          <rect x="24" y="40" width="150" height="104" rx="10" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
          {/* Tape overlap lines */}
          <line x1="24" y1="74" x2="174" y2="74" stroke="#f59e0b" strokeWidth="1" strokeDasharray="4 2" />
          <line x1="24" y1="110" x2="174" y2="110" stroke="#f59e0b" strokeWidth="1" strokeDasharray="4 2" />
          {/* Rubbed port + bolt circles */}
          <circle cx="99" cy="92" r="24" fill="#cbd5e1" stroke="#334155" strokeWidth="2" strokeDasharray="3 1.5" />
          {[
            [48, 58],
            [150, 58],
            [48, 126],
            [150, 126],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="6.5" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.6" />
          ))}
          <text x="99" y="162" fontSize="8" fontWeight="700" fill="#92400e" textAnchor="middle" fontFamily="monospace">Graphite/thumb reveals crisp edges</text>

          {/* Right: Cross-section of pointed transfer stud dimpling blank */}
          <rect x="220" y="114" width="156" height="44" fill="#cbd5e1" stroke="#334155" strokeWidth="1.4" />
          <text x="298" y="146" fontSize="8.5" fontWeight="700" fill="#334155" textAnchor="middle" fontFamily="monospace">ENGINE BLOCK / FLANGE</text>
          {/* Threaded pointed grub screw */}
          <polygon points="292,132 304,132 304,110 298,100 292,110" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.2" />
          {/* Blank plate above being tapped */}
          <rect x="220" y="80" width="156" height="14" fill="#93c5fd" stroke="#1d4ed8" strokeWidth="1.4" />
          <line x1="298" y1="50" x2="298" y2="76" stroke="#059669" strokeWidth="2.2" markerEnd="url(#ct-arrow-emerald)" />
          <text x="298" y="44" fontSize="8.5" fontWeight="700" fill="#059669" textAnchor="middle" fontFamily="monospace">Tap Blank → Exact Dimple!</text>
          <text x="298" y="174" fontSize="8" fill="#dc2626" textAnchor="middle" fontFamily="monospace">Remove transfer studs afterwards</text>
        </g>
      );

    // 15. CONCENTRIC PILOT ENLARGEMENT (DOUBLE HOLE SAW)
    case 'concentric-pilot-enlargement':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            DOUBLE-STACKED HOLE SAW: INNER SAW PILOTS OUTER SAW
          </text>
          {/* Arbor shank */}
          <rect x="184" y="30" width="12" height="58" fill="#475569" stroke="#0f172a" strokeWidth="1.2" />
          {/* Outer target hole saw */}
          <path d="M 122 66 L 258 66 L 258 124 L 248 124 L 248 76 L 132 76 L 132 124 L 122 124 Z" fill="#2563eb" fillOpacity="0.3" stroke="#1d4ed8" strokeWidth="1.6" />
          {/* Inner pilot hole saw (matching existing hole) */}
          <path d="M 156 76 L 224 76 L 224 144 L 216 144 L 216 84 L 164 84 L 164 144 L 156 144 Z" fill="#f59e0b" fillOpacity="0.45" stroke="#b45309" strokeWidth="1.6" />

          {/* Sheet panel with existing smaller hole */}
          <rect x="44" y="128" width="110" height="12" fill="#cbd5e1" stroke="#334155" strokeWidth="1.4" />
          <rect x="226" y="128" width="110" height="12" fill="#cbd5e1" stroke="#334155" strokeWidth="1.4" />

          {/* Callouts */}
          <text x="268" y="88" fontSize="8.5" fontWeight="700" fill="#1d4ed8" fontFamily="monospace">Target Larger</text>
          <text x="268" y="99" fontSize="8.5" fontWeight="700" fill="#1d4ed8" fontFamily="monospace">Hole Saw</text>

          <line x1="154" y1="158" x2="178" y2="144" stroke="#b45309" strokeWidth="1.2" markerEnd="url(#ct-arrow-slate)" />
          <text x="150" y="168" fontSize="8.5" fontWeight="700" fill="#b45309" textAnchor="end" fontFamily="monospace">Original-Size Saw Pilots Concentrically</text>
          <text x="268" y="160" fontSize="8" fill="#059669" fontFamily="monospace">Zero Wander!</text>
        </g>
      );

    // 16. FLOAT-GLASS SURFACE LAPPING
    case 'float-glass-surface-lapping':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            FLOAT-GLASS LAPPING PLATE (≤ 0.02 mm FLATNESS)
          </text>
          {/* Left: Layered stack side view */}
          {/* Rubber mat */}
          <rect x="20" y="144" width="182" height="8" fill="#334155" />
          {/* 12 mm float glass */}
          <rect x="24" y="124" width="174" height="20" fill="#bae6fd" fillOpacity="0.6" stroke="#0284c7" strokeWidth="1.5" />
          <text x="111" y="137" fontSize="8.5" fontWeight="700" fill="#0369a1" textAnchor="middle" fontFamily="monospace">12 mm FLOAT GLASS</text>
          {/* Wet/dry abrasive sheet */}
          <rect x="30" y="118" width="162" height="6" fill="#475569" />
          {/* Workpiece flange */}
          <rect x="66" y="80" width="90" height="38" rx="3" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
          <text x="111" y="102" fontSize="8.5" fontWeight="700" fill="#0f172a" textAnchor="middle" fontFamily="monospace">FLANGE PART</text>
          {/* Even downward pressure arrows */}
          <line x1="86" y1="54" x2="86" y2="76" stroke="#2563eb" strokeWidth="1.6" markerEnd="url(#ct-arrow-blue)" />
          <line x1="136" y1="54" x2="136" y2="76" stroke="#2563eb" strokeWidth="1.6" markerEnd="url(#ct-arrow-blue)" />
          <text x="111" y="48" fontSize="8" fontWeight="700" fill="#2563eb" textAnchor="middle" fontFamily="monospace">Light Even Pressure</text>
          <text x="111" y="168" fontSize="8" fill="#475569" textAnchor="middle" fontFamily="monospace">Rubber Mat Prevents Rocking</text>

          {/* Right: Figure-8 lapping path + Sharpie check */}
          <rect x="224" y="38" width="156" height="132" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
          <text x="302" y="54" fontSize="8.5" fontWeight="700" fill="#0f172a" textAnchor="middle" fontFamily="monospace">FIGURE-8 MOTION</text>
          <path
            d="M 262 96 C 262 72, 294 72, 302 96 C 310 120, 342 120, 342 96 C 342 72, 310 72, 302 96 C 294 120, 262 120, 262 96"
            fill="none"
            stroke="#2563eb"
            strokeWidth="2.2"
          />
          <text x="302" y="136" fontSize="8" fontWeight="700" fill="#059669" textAnchor="middle" fontFamily="monospace">Rotate 90° every 10 strokes</text>
          <text x="302" y="150" fontSize="7.5" fill="#475569" textAnchor="middle" fontFamily="monospace">Ink face w/ Sharpie:</text>
          <text x="302" y="162" fontSize="7.5" fill="#475569" textAnchor="middle" fontFamily="monospace">Stop when low spots clear</text>
        </g>
      );

    // 17. COPPER CHILL-BAR WELD BACKING
    case 'copper-chill-bar-backing':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            COPPER CHILL-BAR BACKING: NON-STICK HEAT SINK
          </text>
          {/* TIG/MIG torch cone from top */}
          <polygon points="186,30 214,30 205,64 195,64" fill="#64748b" stroke="#0f172a" strokeWidth="1.3" />
          {/* Arc glow */}
          <polygon points="200,66 190,94 210,94" fill="#fbbf24" fillOpacity="0.65" />

          {/* Thin steel butt sheets */}
          <rect x="42" y="96" width="144" height="12" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
          <rect x="214" y="96" width="144" height="12" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
          {/* Molten weld puddle bridging gap flush to copper */}
          <path d="M 184 96 Q 200 86 216 96 L 216 108 L 184 108 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="1.4" />

          {/* Heavy Copper backing bar clamped flush underneath */}
          <rect x="112" y="109" width="176" height="32" rx="3" fill="#fed7aa" stroke="#c2410c" strokeWidth="1.8" />
          <rect x="112" y="109" width="176" height="32" rx="3" fill="url(#ct-copper)" />
          <text x="200" y="129" fontSize="9.5" fontWeight="700" fill="#9a3412" textAnchor="middle" fontFamily="monospace">
            SOLID COPPER BAR
          </text>

          {/* Heat dissipation arrows into copper */}
          <line x1="186" y1="112" x2="152" y2="136" stroke="#dc2626" strokeWidth="1.4" markerEnd="url(#ct-arrow-red)" />
          <line x1="214" y1="112" x2="248" y2="136" stroke="#dc2626" strokeWidth="1.4" markerEnd="url(#ct-arrow-red)" />

          {/* Callouts */}
          <text x="52" y="84" fontSize="8.5" fontWeight="700" fill="#334155" fontFamily="monospace">Thin Steel Sheet</text>
          <text x="200" y="160" fontSize="8.5" fontWeight="700" fill="#059669" textAnchor="middle" fontFamily="monospace">
            Steel will NOT fuse to copper → Flat back-bead &amp; ~50% less warp
          </text>
          <text x="200" y="173" fontSize="7.5" fill="#475569" textAnchor="middle" fontFamily="monospace">
            Clamp with zero air gap underneath butt joint or rust hole
          </text>
        </g>
      );

    // 18. PRE-BOW + SKIP-STITCH DISTORTION CONTROL
    case 'pre-bow-distortion-control':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            1. PRESET SHIM PRE-BOW  →  2. BALANCED SKIP-STITCH
          </text>
          {/* Rigid box strongback beam at bottom */}
          <rect x="34" y="124" width="332" height="24" fill="#475569" stroke="#0f172a" strokeWidth="1.5" />
          <text x="200" y="140" fontSize="9" fontWeight="700" fill="#f8fafc" textAnchor="middle" fontFamily="monospace">
            RIGID BOX-SECTION STRONGBACK
          </text>

          {/* Center preset shim */}
          <rect x="184" y="114" width="32" height="10" fill="#f59e0b" stroke="#92400e" strokeWidth="1.2" />
          <text x="200" y="109" fontSize="8" fontWeight="700" fill="#b45309" textAnchor="middle" fontFamily="monospace">0.8 mm Shim</text>

          {/* Pre-bowed plate curved upward in middle, clamped at ends */}
          <path d="M 48 122 Q 200 94 352 122" fill="none" stroke="#2563eb" strokeWidth="4.5" strokeLinecap="round" />

          {/* End Clamps pushing ends down */}
          <line x1="56" y1="86" x2="56" y2="116" stroke="#dc2626" strokeWidth="2.5" markerEnd="url(#ct-arrow-red)" />
          <line x1="344" y1="86" x2="344" y2="116" stroke="#dc2626" strokeWidth="2.5" markerEnd="url(#ct-arrow-red)" />
          <text x="56" y="79" fontSize="8" fontWeight="700" fill="#dc2626" textAnchor="middle" fontFamily="monospace">Clamp</text>
          <text x="344" y="79" fontSize="8" fontWeight="700" fill="#dc2626" textAnchor="middle" fontFamily="monospace">Clamp</text>

          {/* Top balanced stitch sequence bar */}
          <line x1="56" y1="50" x2="344" y2="50" stroke="#94a3b8" strokeWidth="2" />
          {[
            { x: 184, label: '#1' },
            { x: 96, label: '#2' },
            { x: 272, label: '#3' },
            { x: 140, label: '#4' },
            { x: 228, label: '#5' },
          ].map((st) => (
            <g key={st.label}>
              <rect x={st.x} y="46" width="32" height="8" rx="2" fill="#059669" />
              <text x={st.x + 16} y="41" fontSize="8" fontWeight="700" fill="#059669" textAnchor="middle" fontFamily="monospace">
                {st.label}
              </text>
            </g>
          ))}

          <text x="200" y="170" fontSize="8.5" fontWeight="700" fill="#0f172a" textAnchor="middle" fontFamily="monospace">
            Weld shrinkage pulls pre-bow dead flat upon cooling — unclamp ONLY when cold!
          </text>
        </g>
      );

    // 19. MDF + THREADED-ROD JIG BOARD
    case 'mdf-threaded-rod-jig':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            MDF JIG BOARD + STEEL STANDOFFS (SIDE ELEVATION)
          </text>
          {/* MDF board on torsion base */}
          <rect x="26" y="136" width="348" height="16" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
          <text x="200" y="147" fontSize="8.5" fontWeight="700" fill="#92400e" textAnchor="middle" fontFamily="monospace">
            25 mm MDF BOARD + TAPED 1:1 PRINTED LAYOUT
          </text>
          {/* Steel box torsion frame underneath */}
          <rect x="44" y="152" width="312" height="14" fill="#64748b" stroke="#0f172a" strokeWidth="1.2" />

          {/* Vertical threaded rods + steel pipe standoffs */}
          {[86, 204, 322].map((x, idx) => (
            <g key={idx}>
              {/* Threaded rod */}
              <line x1={x} y1="46" x2={x} y2="174" stroke="#334155" strokeWidth="3.5" />
              {/* Steel pipe standoff sleeve keeping heat off wood */}
              <rect x={x - 7} y="82" width="14" height="54" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.3" />
              {/* Fender washer + nut */}
              <rect x={x - 13} y="132" width="26" height="4" fill="#334155" />
              <rect x={x - 10} y="54" width="20" height="7" fill="#334155" />
              {/* Bush sleeve / pickup held above */}
              <rect x={x - 12} y="62" width="24" height="20" rx="2" fill="#93c5fd" stroke="#1d4ed8" strokeWidth="1.5" />
            </g>
          ))}

          {/* Wishbone tubes connecting elevated pickups */}
          <line x1="98" y1="72" x2="192" y2="72" stroke="#2563eb" strokeWidth="6" />
          <line x1="216" y1="72" x2="310" y2="72" stroke="#2563eb" strokeWidth="6" />

          {/* Air-gap standoff dimension */}
          <line x1="48" y1="82" x2="48" y2="136" stroke="#dc2626" strokeWidth="1.2" markerStart="url(#ct-arrow-red)" markerEnd="url(#ct-arrow-red)" />
          <text x="54" y="108" fontSize="8" fontWeight="700" fill="#dc2626" fontFamily="monospace">60 mm</text>
          <text x="54" y="119" fontSize="7.5" fill="#dc2626" fontFamily="monospace">heat gap</text>

          <text x="200" y="40" fontSize="8.5" fontWeight="700" fill="#1d4ed8" textAnchor="middle" fontFamily="monospace">
            Tack Solid in Jig → Unbolt &amp; Finish-Weld Open (Flip Board for L/R Mirror!)
          </text>
        </g>
      );

    // 20. FOIL-DAM STAINLESS BACK-PURGE
    case 'foil-dam-back-purge':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            ALUMINIUM-FOIL DAM BACK-PURGE (ARGON DISPLACES AIR UP)
          </text>
          {/* Stainless tube slightly inclined upward left → right */}
          <g transform="rotate(-7 200 105)">
            <rect x="64" y="76" width="272" height="58" fill="#e0f2fe" fillOpacity="0.65" stroke="#334155" strokeWidth="2" />
            {/* Center TIG weld seam */}
            <line x1="200" y1="76" x2="200" y2="134" stroke="#f59e0b" strokeWidth="3.5" />
            {/* Foil tape dams at both ends */}
            <rect x="58" y="74" width="10" height="62" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.4" />
            <rect x="332" y="74" width="10" height="62" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.4" />

            {/* Lower Argon inlet hose + stainless wool diffuser */}
            <line x1="14" y1="116" x2="86" y2="116" stroke="#2563eb" strokeWidth="3.5" />
            <ellipse cx="92" cy="116" rx="11" ry="8" fill="#cbd5e1" stroke="#475569" strokeWidth="1.3" strokeDasharray="2 1.5" />

            {/* Laminar Argon flow arrows */}
            <line x1="114" y1="114" x2="176" y2="114" stroke="#2563eb" strokeWidth="1.5" markerEnd="url(#ct-arrow-blue)" />
            <line x1="220" y1="104" x2="306" y2="92" stroke="#2563eb" strokeWidth="1.5" markerEnd="url(#ct-arrow-blue)" />

            {/* Small 3-4 mm vent hole at HIGHEST point */}
            <circle cx="337" cy="84" r="3" fill="#dc2626" />
            <line x1="342" y1="84" x2="372" y2="76" stroke="#dc2626" strokeWidth="1.6" markerEnd="url(#ct-arrow-red)" />
          </g>

          {/* Callouts */}
          <text x="16" y="158" fontSize="8" fontWeight="700" fill="#2563eb" fontFamily="monospace">Argon In (Low)</text>
          <text x="16" y="170" fontSize="7.5" fill="#475569" fontFamily="monospace">+ SS wool diffuser</text>
          <text x="200" y="54" fontSize="8.5" fontWeight="700" fill="#b45309" textAnchor="middle" fontFamily="monospace">TIG Weld Seam (2–4 L/min hold)</text>
          <text x="384" y="54" fontSize="8" fontWeight="700" fill="#dc2626" textAnchor="end" fontFamily="monospace">3–4 mm Vent (High Point)</text>
          <text x="384" y="168" fontSize="8" fontWeight="700" fill="#059669" textAnchor="end" fontFamily="monospace">Zero-sugaring bright root!</text>
        </g>
      );

    // 21. STRING-BOX ALIGNMENT & ±20° CASTER SWEEP
    case 'string-box-caster-sweep':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            PARALLEL STRING BOX (TOE) + ±20° SWEEP (CASTER)
          </text>
          {/* Left: Top-down parallel string box around chassis */}
          {/* 4 Jack stands */}
          {[
            [24, 42],
            [208, 42],
            [24, 148],
            [208, 148],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="4.5" fill="#dc2626" />
          ))}
          {/* Parallel fishing lines */}
          <line x1="24" y1="42" x2="208" y2="42" stroke="#f59e0b" strokeWidth="1.8" />
          <line x1="24" y1="148" x2="208" y2="148" stroke="#f59e0b" strokeWidth="1.8" />
          <line x1="24" y1="42" x2="24" y2="148" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="208" y1="42" x2="208" y2="148" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />

          {/* Car chassis box */}
          <rect x="52" y="64" width="128" height="62" rx="12" fill="#e2e8f0" stroke="#475569" strokeWidth="1.3" />
          {/* 4 Wheels (front slightly toed in) */}
          <rect x="64" y="54" width="28" height="10" rx="2" fill="#1e293b" />
          <rect x="64" y="126" width="28" height="10" rx="2" fill="#1e293b" />
          <rect x="140" y="55" width="28" height="10" rx="2" fill="#2563eb" transform="rotate(6 154 60)" />
          <rect x="140" y="125" width="28" height="10" rx="2" fill="#2563eb" transform="rotate(-6 154 130)" />

          {/* d_front & d_rear arrows */}
          <line x1="166" y1="42" x2="166" y2="57" stroke="#dc2626" strokeWidth="1.4" />
          <line x1="142" y1="42" x2="142" y2="54" stroke="#059669" strokeWidth="1.4" />
          <text x="171" y="36" fontSize="7.5" fontWeight="700" fill="#dc2626" fontFamily="monospace">d_front</text>
          <text x="114" y="36" fontSize="7.5" fontWeight="700" fill="#059669" fontFamily="monospace">d_rear</text>
          <text x="116" y="170" fontSize="8" fontWeight="700" fill="#0f172a" textAnchor="middle" fontFamily="monospace">
            Front &gt; Rear = Toe-In
          </text>

          {/* Right: ±20° Caster sweep diagram */}
          <rect x="234" y="38" width="150" height="134" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
          <text x="309" y="53" fontSize="8.5" fontWeight="700" fill="#0f172a" textAnchor="middle" fontFamily="monospace">±20° CASTER SWEEP</text>
          {/* Slip plate tile */}
          <rect x="275" y="72" width="68" height="68" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="1" strokeDasharray="3 2" />
          {/* Straight, +20°, -20° wheel footprints */}
          <rect x="301" y="84" width="16" height="44" rx="3" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" />
          <rect x="301" y="84" width="16" height="44" rx="3" fill="none" stroke="#2563eb" strokeWidth="1.8" transform="rotate(20 309 106)" />
          <rect x="301" y="84" width="16" height="44" rx="3" fill="none" stroke="#dc2626" strokeWidth="1.8" transform="rotate(-20 309 106)" />
          <text x="309" y="154" fontSize="8" fontWeight="700" fill="#2563eb" textAnchor="middle" fontFamily="monospace">τ ≈ 1.462 × (γ_out − γ_in)</text>
          <text x="309" y="166" fontSize="7.5" fill="#475569" textAnchor="middle" fontFamily="monospace">Cancels KPI identically!</text>
        </g>
      );

    // 22. DIAGONAL SQUARING + WATER-TUBE MANOMETER LEVEL
    case 'diagonal-square-water-level':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            1. DUAL-DIAGONAL SQUARING  |  2. WATER-TUBE LEVEL
          </text>
          {/* Left: Frame rectangle + diagonals */}
          <rect x="28" y="42" width="150" height="96" fill="none" stroke="#0f172a" strokeWidth="2.4" />
          <line x1="28" y1="42" x2="178" y2="138" stroke="#2563eb" strokeWidth="1.6" strokeDasharray="5 3" />
          <line x1="178" y1="42" x2="28" y2="138" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="5 3" />
          <text x="103" y="36" fontSize="8.5" fontWeight="700" fill="#0f172a" textAnchor="middle" fontFamily="monospace">L</text>
          <text x="18" y="94" fontSize="8.5" fontWeight="700" fill="#0f172a" textAnchor="middle" fontFamily="monospace">W</text>
          <text x="64" y="64" fontSize="8.5" fontWeight="700" fill="#2563eb" fontFamily="monospace">D1</text>
          <text x="128" y="64" fontSize="8.5" fontWeight="700" fill="#dc2626" fontFamily="monospace">D2</text>
          <text x="103" y="156" fontSize="8" fontWeight="700" fill="#059669" textAnchor="middle" fontFamily="monospace">D1 = D2 = √(L²+W²)</text>
          <text x="103" y="168" fontSize="7.5" fill="#475569" textAnchor="middle" fontFamily="monospace">+ verify opposite rails equal</text>

          {/* Right: Water-tube manometer across uneven garage floor */}
          <path d="M 212 152 L 386 140" stroke="#64748b" strokeWidth="2" />
          <text x="299" y="166" fontSize="7.5" fill="#64748b" textAnchor="middle" fontFamily="monospace">Sloped Garage Floor</text>

          {/* Two stands / posts */}
          <rect x="228" y="54" width="14" height="96" fill="#cbd5e1" stroke="#334155" strokeWidth="1.2" />
          <rect x="356" y="48" width="14" height="94" fill="#cbd5e1" stroke="#334155" strokeWidth="1.2" />

          {/* U-shaped clear vinyl hose filled with colored water */}
          <path d="M 244 58 L 244 134 Q 244 146 258 146 L 340 140 Q 354 140 354 128 L 354 58" fill="none" stroke="#94a3b8" strokeWidth="7" strokeLinecap="round" />
          <path d="M 244 84 L 244 134 Q 244 146 258 146 L 340 140 Q 354 140 354 128 L 354 84" fill="none" stroke="#0284c7" strokeWidth="4.5" />

          {/* Exact gravity horizontal datum connecting both menisci */}
          <line x1="216" y1="84" x2="384" y2="84" stroke="#059669" strokeWidth="1.4" strokeDasharray="4 2" />
          <text x="299" y="76" fontSize="8.5" fontWeight="700" fill="#059669" textAnchor="middle" fontFamily="monospace">EXACT GRAVITY LEVEL (±0.3 mm)</text>
        </g>
      );

    // 23. PLUMB-BOB FLOOR DATUM PROJECTION
    case 'plumb-bob-floor-datum':
      return (
        <g>
          <text x="16" y="18" fontSize="9.5" fontWeight="700" fill="#0f172a" fontFamily="monospace">
            PLUMB-BOB 3D CHASSIS → 2D FLOOR DATUM PROJECTION
          </text>
          {/* Leveled chassis rail above */}
          <rect x="52" y="42" width="296" height="18" rx="3" fill="#cbd5e1" stroke="#334155" strokeWidth="1.6" />
          <text x="200" y="54" fontSize="8.5" fontWeight="700" fill="#0f172a" textAnchor="middle" fontFamily="monospace">
            LEVELED CHASSIS PICKUP DATUMS (ON 4 STANDS)
          </text>

          {/* 3 Plumb lines dropping vertically onto floor tape */}
          {[92, 200, 308].map((x, idx) => (
            <g key={idx}>
              <circle cx={x} cy="60" r="3" fill="#2563eb" />
              <line x1={x} y1="60" x2={x} y2="128" stroke="#dc2626" strokeWidth="1.2" strokeDasharray="3 2" />
              {/* Brass pointed plumb bob */}
              <polygon points={`${x - 5},118 ${x + 5},118 ${x},134`} fill="#d97706" stroke="#78350f" strokeWidth="1" />
              {/* Masking tape patch on floor */}
              <rect x={x - 16} y="138" width="32" height="14" rx="1" fill="#fef3c7" stroke="#d97706" strokeWidth="1.1" />
              {/* X mark on tape */}
              <line x1={x - 4} y1="142" x2={x + 4} y2="148" stroke="#0f172a" strokeWidth="1.4" />
              <line x1={x + 4} y1="142" x2={x - 4} y2="148" stroke="#0f172a" strokeWidth="1.4" />
            </g>
          ))}

          {/* Snapped chalk centerline on floor */}
          <line x1="34" y1="145" x2="366" y2="145" stroke="#2563eb" strokeWidth="1.5" strokeDasharray="6 3" />

          {/* Dimension spans on floor */}
          <line x1="92" y1="164" x2="200" y2="164" stroke="#059669" strokeWidth="1.2" markerStart="url(#ct-arrow-emerald)" markerEnd="url(#ct-arrow-emerald)" />
          <line x1="200" y1="164" x2="308" y2="164" stroke="#059669" strokeWidth="1.2" markerStart="url(#ct-arrow-emerald)" markerEnd="url(#ct-arrow-emerald)" />
          <text x="146" y="176" fontSize="8" fontWeight="700" fill="#059669" textAnchor="middle" fontFamily="monospace">LH Offset</text>
          <text x="254" y="176" fontSize="8" fontWeight="700" fill="#059669" textAnchor="middle" fontFamily="monospace">RH Offset (= Symmetry)</text>
        </g>
      );

    default:
      return (
        <g>
          <text x="200" y="100" fontSize="10" fill="#64748b" textAnchor="middle" fontFamily="monospace">
            Workshop Technical Schematic
          </text>
        </g>
      );
  }
}

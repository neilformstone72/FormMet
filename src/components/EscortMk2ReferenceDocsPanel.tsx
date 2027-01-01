import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Images,
  Layers,
  RotateCcw,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ESCORT_MK1_MAGNUM_PANELS,
  ESCORT_MK2_DATUM_TABLE,
  ESCORT_MK2_GR4_ENVELOPE_TABLE,
  ESCORT_MK2_GR4_MSUK_279,
  ESCORT_MK2_MAGNUM_PANELS,
  ESCORT_MK2_SECTION_44_9,
  MAGNUM_ESCORT_CATALOG_URLS,
  getEscortMk2Group4EnvelopeCompliance,
  getEscortMk2JigCheckDiagonals,
  getEscortMk2StrutTowerGeometry,
} from '../data/escortMk2ChassisData';
import { exportEscortMk2JigCheckPDF } from '../utils/escortMk2JigPdf';

const FORD_MANUAL_IMG_SRC = '/assets/aistudio/image_d80cd162.png';
const RALLY_PREP_PDF_SRC = '/assets/aistudio/Ford-Escort-Rally-Preparation.pdf';
const MAGNUM_BROCHURE_PDF_SRC = '/assets/aistudio/Magnum-Classic-Ford-Brochure_48c509d0.pdf';
const HAYNES_SIERRA_PDF_SRC = '/assets/aistudio/Haynes_Ford_Sierra_Service_And_Repair_Manual_a16ec6c8.pdf';

type DocTab =
  | 'rally-prep'
  | 'ford-44-9'
  | 'msuk-gr4-279'
  | 'magnum-brochure'
  | 'haynes-sierra'
  | 'series-x'
  | 'scan-archive';

interface PdfBookmark {
  label: string;
  page: number;
  note?: string;
}

const RALLY_PREP_BOOKMARKS: PdfBookmark[] = [
  { label: 'Cover & Contents', page: 1 },
  { label: 'Ch.1 Bodyshell & Type 49', page: 6 },
  { label: 'Bulkhead Gusset Drawing (§1.1)', page: 9 },
  { label: 'Strut Brace & Rad Mount (§1.7–1.8)', page: 16 },
  { label: 'Ch.2 Safety & Rollcages', page: 19 },
  { label: 'Rear Fireproof Bulkhead (§2.7)', page: 24 },
  { label: 'Ch.4 Front Suspension & ARB', page: 27 },
  { label: 'Ch.5 Rear Suspension & Turrets', page: 35 },
  { label: '4-Link Bracket Drawings (§5.7)', page: 46 },
  { label: 'Ch.6 Rear Axle, Atlas & Wheels', page: 51 },
  { label: 'Ch.7 Gearboxes (Rocket / ZF)', page: 68 },
  { label: 'Ch.8 Steering Rack & Column', page: 77 },
  { label: 'Ch.9 Brakes & Pedal Box', page: 80 },
  { label: 'Ch.10 Sump Guard & Chassis Skids', page: 89 },
  { label: 'Ch.11 Electrics & Looms', page: 98 },
  { label: 'Ch.12 Jacking Points & Torques', page: 125 },
  { label: 'Ch.13 RS2000 Group 1 Prep', page: 146 },
];

const MAGNUM_BOOKMARKS: PdfBookmark[] = [
  { label: 'Cover & Index', page: 1 },
  { label: 'Escort Mk1 Panels (pp. 8–23)', page: 8 },
  { label: 'Mk1 Chassis & Underbody (p. 20)', page: 20 },
  { label: 'Escort Mk2 Panels (pp. 24–39)', page: 24 },
  { label: 'Mk2 Chassis Rails & Floors (p. 37)', page: 37 },
  { label: 'RS2000 Nose & Front Panels (p. 40)', page: 40 },
];

const HAYNES_SIERRA_BOOKMARKS: PdfBookmark[] = [
  { label: 'Cover & Contents', page: 1 },
  { label: 'Routine Maintenance & Capacities', page: 14 },
  { label: 'Ch.1 SOHC "Pinto" Engine', page: 32 },
  { label: 'Cooling, Fuel & Carburettors', page: 86 },
  { label: 'Ignition & Electrical', page: 138 },
  { label: 'Clutch & Gearboxes', page: 170 },
  { label: 'Suspension, Steering & Brakes', page: 220 },
];

type ArchiveCategory = 'all' | 'blueprints' | 'panels' | 'aero';

interface ArchiveDocItem {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<ArchiveCategory, 'all'>;
  src: string;
  downloadName: string;
  sourceNote: string;
}

const ARCHIVE_ITEMS: ArchiveDocItem[] = [
  {
    id: 'mk2-dim-spread',
    title: 'Ford Section 44-9 — Complete Frame Dimensions Spread (Nov 1974)',
    subtitle: 'Full plan, side elevation & Section A-A front strut tower dimensions (Escort ’75 Onwards)',
    category: 'blueprints',
    src: '/assets/aistudio/MK2-Dim2_911cd520.jpg',
    downloadName: 'Ford-Escort-Mk2-Section-44-9-Full-Spread.jpg',
    sourceNote: 'Ford Body and Sheet Metal Workshop Manual, Section 44-9',
  },
  {
    id: 'mk2-dim-front',
    title: 'Ford Fig. 51 — Front Half & Section A-A Strut Tower Zoom',
    subtitle: 'Close-up of front chassis rails, Datum O, 615.4 / 654.4 mm widths & 9°15′ strut towers',
    category: 'blueprints',
    src: '/assets/aistudio/MK2-Dim1_67ed710d.jpg',
    downloadName: 'Ford-Escort-Mk2-Fig51-Front-Dimensions.jpg',
    sourceNote: 'Ford Workshop Manual, Fig. 51 Frame Dimensions',
  },
  {
    id: 'mk2-dim-rear',
    title: 'Ford Section 44-9 — Rear Half & Leaf-Spring Anchor Zoom',
    subtitle: 'Close-up of 1029.6 mm front hanger, 862.0 mm rear shackle & 1154.95 mm over-axle sweep',
    category: 'blueprints',
    src: '/assets/aistudio/Mk2-Dim3_8cdcd890.jpg',
    downloadName: 'Ford-Escort-Mk2-Section-44-9-Rear-Dimensions.jpg',
    sourceNote: 'Ford Workshop Manual, Section 44-9',
  },
  {
    id: 'mk1-tolerance-jig',
    title: 'Escort Mk1 Body Tolerance Chart (47-6) & Mk2 1:10 Chassis Rail Scale Jig',
    subtitle: '2-Door Saloon imperial body opening chart paired with machined 1:10 chassis rail profile template',
    category: 'blueprints',
    src: '/assets/aistudio/Ford_Escort_Scale-1_b8244741.jpg',
    downloadName: 'Ford-Escort-Mk1-Tolerance-Chart-And-Scale-Jig.jpg',
    sourceNote: 'Factory Body Tolerance Chart 47-6 + workshop scale rail template',
  },
  {
    id: 'rs1800-scale-1-15',
    title: 'Ford Escort RS1800 — 1:15 Scale Orthographic Blueprint & Cross-Sections A–H',
    subtitle: 'Plan, side elevation & body cross-sections A through H (Z. Dutkiewicz, Drawing 25, Sheet 1/5)',
    category: 'blueprints',
    src: '/assets/aistudio/s-l1600_af1a5388.jpg',
    downloadName: 'Ford-Escort-RS1800-Scale-1-15-Blueprint.jpg',
    sourceNote: 'Scale 1:15 orthographic drawing with 1.0 m reference grid',
  },
  {
    id: 'rally-design-panels',
    title: 'Rally Design — Escort Mk2 Body Repair Panels Catalogue Page (1975–80)',
    subtitle: 'Illustrated body panel breakdown and complete 25-19-* / 25-16-* part number listing',
    category: 'blueprints',
    src: '/assets/aistudio/EscortMK2BodyPanels_206cefef.jpg',
    downloadName: 'Rally-Design-Escort-Mk2-Body-Panels.jpg',
    sourceNote: 'Rally Design UK catalogue scan',
  },
  {
    id: 'boreham-p22-firewall',
    title: 'Ford Escort Rally Preparation §2.7 — Back Bulkhead Fireproofing (p. 22)',
    subtitle: '18 swg dural rear bulkhead fabrication instructions, Mk1/Mk2 RS Finis codes (9051811–9052813) & cockpit photo',
    category: 'blueprints',
    src: '/assets/aistudio/image_291a9e03.png',
    downloadName: 'Boreham-Rally-Prep-p22-Rear-Bulkhead-Fireproofing.png',
    sourceNote: 'Ford Escort Rally Preparation Manual, page 22',
  },
  {
    id: 'mk2-inner-front',
    title: 'Escort Mk2 Inner Front Panel Assembly (Radiator Support & Slam Panel)',
    subtitle: 'Radiator aperture, vertical bonnet-catch strut, headlamp mounts & lower front crossmember',
    category: 'panels',
    src: '/assets/aistudio/image_df7a9dc0.png',
    downloadName: 'Escort-Mk2-Inner-Front-Panel.png',
    sourceNote: 'Reference pressing photograph',
  },
  {
    id: 'mk1-inner-front',
    title: 'Escort Mk1 Inner Front Panel Assembly (Radiator Support & Slam Panel)',
    subtitle: 'Mk1 radiator opening, upper slam panel & twin-hole lower crossmember pressing',
    category: 'panels',
    src: '/assets/aistudio/image_7516331a.png',
    downloadName: 'Escort-Mk1-Inner-Front-Panel.png',
    sourceNote: 'Reference pressing photograph',
  },
  {
    id: 'mk2-inner-wing-bare',
    title: 'Escort Mk2 Inner Wing / Front Apron Panel (Bare Steel)',
    subtitle: 'Strut tower dome, outer wing mounting flange, stiffening ribs & front bulkhead return',
    category: 'panels',
    src: '/assets/aistudio/image_52607a1a.png',
    downloadName: 'Escort-Mk2-Inner-Wing-Bare-Steel.png',
    sourceNote: 'Bare-steel pressing reference',
  },
  {
    id: 'mk2-inner-wing-edp',
    title: 'Escort Mk2 Inner Wing / Front Apron Panel (EDP Black — Strut Mount Detail)',
    subtitle: 'Reinforced strut top plate, wing rail flange & lower chassis leg seam',
    category: 'panels',
    src: '/assets/aistudio/image_d916c6d1.png',
    downloadName: 'Escort-Mk2-Inner-Wing-EDP.png',
    sourceNote: 'EDP-coated pressing reference',
  },
  {
    id: 'mk1-mk2-firewall',
    title: 'Escort Mk1/Mk2 Front Firewall / Bulkhead Pressing',
    subtitle: 'Bellhousing tunnel cutout, heater recess, steering column & pedal-box aperture pressings',
    category: 'panels',
    src: '/assets/aistudio/image_a97baa44.png',
    downloadName: 'Escort-Mk1-Mk2-Front-Bulkhead-Firewall.png',
    sourceNote: 'Reference pressing photograph',
  },
  {
    id: 'mk1-mk2-floorpan-bare',
    title: 'Escort Mk1/Mk2 Complete One-Piece Floorpan & Rear Seat Crossmember (Bare Steel)',
    subtitle: 'Pressed stiffening flutes, transmission tunnel, handbrake recess & seat crossmember',
    category: 'panels',
    src: '/assets/aistudio/image_02daa78a.png',
    downloadName: 'Escort-Mk1-Mk2-Complete-Floorpan-Bare-Steel.png',
    sourceNote: 'Bare-steel pressing reference',
  },
  {
    id: 'mk1-mk2-floorpan-edp',
    title: 'Escort Mk1/Mk2 Complete One-Piece Floorpan & Rear Seat Crossmember (EDP Black)',
    subtitle: 'Underside & tunnel swaging detail with rear seat crossmember lightening depressions',
    category: 'panels',
    src: '/assets/aistudio/image_ed57acae.png',
    downloadName: 'Escort-Mk1-Mk2-Complete-Floorpan-EDP.png',
    sourceNote: 'EDP-coated pressing reference',
  },
  {
    id: 'mk2-outer-sill',
    title: 'Escort Mk2 Outer Sill / Rocker Panel Pressing (2-Door)',
    subtitle: 'Full-length door sill profile with rear quarter-panel transition and pinch weld',
    category: 'panels',
    src: '/assets/aistudio/image_2c28cd6e.png',
    downloadName: 'Escort-Mk2-Outer-Sill-2Door.png',
    sourceNote: 'Reference pressing photograph',
  },
  {
    id: 'rear-chassis-leg',
    title: 'Escort Mk1/Mk2 Rear Over-Axle Chassis Leg Rail (Bare Steel)',
    subtitle: 'Over-axle arch sweep, front leaf-spring mount & rear shackle crush-tube detail',
    category: 'panels',
    src: '/assets/aistudio/escort-rear-chassis-rail-ref.png',
    downloadName: 'Escort-Mk1-Mk2-Rear-Chassis-Leg-Rail.png',
    sourceNote: 'Bare-steel pressing reference',
  },
  {
    id: 'mk2-boot-floor',
    title: 'Escort Mk2 Complete Rear Boot Floor Pan Pressing (Bare Steel)',
    subtitle: 'Differential nose clearance pressing, fore-aft structural ribs & rear tank/spare well cutouts',
    category: 'panels',
    src: '/assets/aistudio/escort-mk2-boot-floor-ref.png',
    downloadName: 'Escort-Mk2-Boot-Floor-Pan.png',
    sourceNote: 'Bare-steel pressing reference',
  },
  {
    id: 'mk2-back-panel',
    title: 'Escort Mk2 Complete Rear Back Panel (Inside & Outer Face)',
    subtitle: 'Top: inner boot-catch box, lamp boxes & bumper iron brackets · Bottom: outer face & number-plate recess',
    category: 'panels',
    src: '/assets/aistudio/escort-mk2-back-panel-ref.png',
    downloadName: 'Escort-Mk2-Complete-Back-Panel-Inside-Outer.png',
    sourceNote: 'Inner and outer face reference illustration',
  },
  {
    id: 'spare-wheel-well',
    title: 'Escort Mk1/Mk2 Rear Quarter / Spare-Wheel Well Pressing',
    subtitle: 'Pressed half-drum spare-wheel / rear lower pocket panel with upper mounting flange',
    category: 'panels',
    src: '/assets/aistudio/image_c8c39f7f.png',
    downloadName: 'Escort-Mk1-Mk2-Spare-Wheel-Well.png',
    sourceNote: 'Reference pressing photograph',
  },
  {
    id: 'gr4-arch-side',
    title: 'Escort Group 4 / Forest Steel Wheel Arch Flare (Side Profile)',
    subtitle: 'Deep-dish fabricated steel rally arch flare showing leading-edge taper & flange lip',
    category: 'panels',
    src: '/assets/aistudio/image_b66e734d.png',
    downloadName: 'Escort-Group4-Steel-Wheel-Arch-Side.png',
    sourceNote: 'Bare-steel fabrication reference',
  },
  {
    id: 'gr4-arch-front',
    title: 'Escort Group 4 / Forest Steel Wheel Arch Flare (Elevation View)',
    subtitle: 'Full arch radius and return lip geometry for tarmac / forest wide-track conversion',
    category: 'panels',
    src: '/assets/aistudio/image_c03df952.png',
    downloadName: 'Escort-Group4-Steel-Wheel-Arch-Elevation.png',
    sourceNote: 'Bare-steel fabrication reference',
  },
  {
    id: 'mexico-chin-spoiler',
    title: 'Escort Mk2 RS Mexico Front Chin Spoiler',
    subtitle: 'Flat-front RS Mexico lower chin spoiler profile and bumper integration',
    category: 'aero',
    src: '/assets/aistudio/image_2f1f815b.png',
    downloadName: 'Escort-Mk2-RS-Mexico-Front-Spoiler.png',
    sourceNote: 'Repliglass composite aero reference',
  },
  {
    id: 'flat-front-bib-spoiler',
    title: 'Escort Mk2 Flat-Front Deep Bib Spoiler',
    subtitle: 'Period flat-front lower bib air dam with quarter-bumper and grille alignment',
    category: 'aero',
    src: '/assets/aistudio/image_f007242e.png',
    downloadName: 'Escort-Mk2-Flat-Front-Bib-Spoiler.png',
    sourceNote: 'Repliglass composite aero reference',
  },
  {
    id: 'mk2-rear-spoiler-mould',
    title: 'Escort Mk2 Rear Boot-Lip Spoiler Moulding',
    subtitle: 'RS2000 / Group 4 style rear deck-lid spoiler profile before fitment',
    category: 'aero',
    src: '/assets/aistudio/image_e5ce1a8e.png',
    downloadName: 'Escort-Mk2-Rear-Boot-Spoiler.png',
    sourceNote: 'Alfa Motorsport composite reference',
  },
  {
    id: 'mk2-gr4-rear-3q',
    title: 'Escort Mk2 Group 4 Rally Car — Rear 3/4 Reference',
    subtitle: 'Forest arches, RS boot-lip spoiler, rear lamp panel, bumper & mudflap placement',
    category: 'aero',
    src: '/assets/aistudio/image_579c33c2.png',
    downloadName: 'Escort-Mk2-Group4-Rear-3-4-Reference.png',
    sourceNote: 'Competition rally car reference photograph',
  },
  {
    id: 'haynes-maidstone-mk2',
    title: 'Haynes of Maidstone Rallye Sport Escort Mk2 — Front 3/4 Forest Spec',
    subtitle: 'Period UK Rallye Sport Centre forest-arched flat-front Mk2 with auxiliary lamp pods',
    category: 'aero',
    src: '/assets/aistudio/image_793abe5b.png',
    downloadName: 'Haynes-Maidstone-Escort-Mk2-Rally-Spec.png',
    sourceNote: 'Period rally car reference photograph',
  },
  {
    id: 'rs200-evo-front',
    title: 'Ford RS200 Evolution Group B Rally Car — Front 3/4 Reference',
    subtitle: 'Works Shell / Ford Motorsport livery, twin Hella lamps, roof intake & suspension stance',
    category: 'aero',
    src: '/assets/aistudio/image_3b22ae07.png',
    downloadName: 'Ford-RS200-Evolution-Front-3-4.png',
    sourceNote: 'Reference motorsport photograph',
  },
  {
    id: 'rs200-evo-rear',
    title: 'Ford RS200 Evolution Group B Rally Car — Rear 3/4 Reference',
    subtitle: 'Rear clamshell vents, wing geometry, Speedline wheels & twin exhaust exit layout',
    category: 'aero',
    src: '/assets/aistudio/image_e456040c.png',
    downloadName: 'Ford-RS200-Evolution-Rear-3-4.png',
    sourceNote: 'Reference motorsport photograph',
  },
];

const SERIES_X_BASE_SPECS = [
  { label: 'Wheelbase', value: '2,400–2,407 mm', note: 'Base 2-door Escort Mk2 RS2000 shell' },
  { label: 'Front Track (Standard)', value: '1,260–1,270 mm', note: 'Before Series X wide wheels/arches' },
  { label: 'Rear Track (Standard)', value: '1,280–1,296 mm', note: 'Standard English / Atlas width' },
  { label: 'Overall Length', value: '4,107 mm', note: 'With polyurethane RS2000 droop-snoot nose cone' },
  { label: 'Standard Body Width', value: '1,595 mm', note: 'Un-arched 2-door steel body' },
  { label: 'Overall Height', value: '1,385 mm', note: 'Standard factory ride height' },
  { label: 'Kerb Weight', value: '940–978 kg', note: '940 kg early (1975–78) to 978 kg later spec' },
  {
    label: 'Factory RS Shell Differences',
    value: 'Type 49 + Anti-Tramp + Offset Top Mounts',
    note: 'RS models (Mexico, RS1800, RS2000): Type 49 strengthening, rear radius arms, revised 1977+ offset top strut mounts',
  },
];

const SERIES_X_WHEELS_PARTS = [
  {
    partNo: '905 3100',
    item: '7.5J × 13" RS Four-Spoke Alloy Wheel (Series X Wide Arch)',
    pairing: '205/60 VR13 tyres (Pirelli Cinturato CN36 or P6)',
    notes: 'Listed specifically for Escort & Capri with wing extensions',
  },
  {
    partNo: '905 3134',
    item: '6J × 13" RS Four-Spoke Alloy Wheel (Standard / Narrow Arch)',
    pairing: '175/70 × 13 or 195/60 × 13 tyres',
    notes: 'Standard un-arched Escort Mk2 RS fitment',
  },
  {
    partNo: '905 3139',
    item: 'UNF Alloy Wheel Nuts (Black)',
    pairing: 'RS Four-Spoke Alloy range',
    notes: 'Period factory black finish',
  },
  {
    partNo: '905 1214',
    item: 'RS Alloy Wheel Centre Caps',
    pairing: 'RS Four-Spoke Alloy range',
    notes: 'Period Rallye Sport hub cap',
  },
  {
    partNo: '905 5070',
    item: 'Speedometer Recalibration Kit',
    pairing: 'Mandatory with 7.5J × 13" & 205/60 VR13',
    notes: 'Corrects speedo gearing for wide-arch tyre rolling radius',
  },
  {
    partNo: '905 0260 / 905 1205',
    item: 'Competition Magnesium Wheels (6 × 13" & 7 × 13")',
    pairing: 'Mk1/Mk2 Group 1 / Group 4 tarmac & forest',
    notes: 'Cross-referenced in 1970s Ford RS Parts Catalogue & Boreham Manual p. 54',
  },
];

const SERIES_X_UPGRADE_GROUPS = [
  {
    group: 'Exterior & Aero (UK Series X vs German Group 1/2 Zakspeed "Spezial")',
    items: [
      'RS2000 Droop-Snoot Kit: deeper chin air dam blending smoothly into front wing arch extensions.',
      'Flat-Front Kit (1100 / 1300 / 1600 / Mexico / RS1800): tall or short alloy/fibreglass bib spoilers, often with brake cooling ducts.',
      'Wing Extensions (Arches): 4 flared fibreglass or polyurethane arch extensions bonded/blended to front wings and rear quarters. German Group 2 / Zakspeed "Spezial" widened the arch flare significantly further than the road-oriented UK Series X kit.',
      'Rear Spoiler: standard RS2000 rubber/polyurethane boot-lip spoiler.',
    ],
  },
  {
    group: 'Engine (2.0L SOHC Pinto Dealer Tuning)',
    items: [
      'Stock RS2000 Baseline: 110 bhp @ 5,500 rpm and 119 lb·ft @ 4,000 rpm via single twin-choke Weber 32/36 DGAV carburettor.',
      'Series X / RS Dealer Engine Pack: twin Weber 40 DCOE or 44 IDF carburettors on RS inlet manifold, uprated camshaft, high-compression pistons, and tubular 4-branch exhaust manifold (output pushed toward 135–155+ bhp).',
    ],
  },
  {
    group: 'Suspension, Axle Location & Braking',
    items: [
      'Chassis & Suspension: heavy-duty front crossmember and stiffer bushes, uprated Bilstein gas-filled MacPherson strut inserts and rear dampers, lowered uprated coil springs, rear axle anti-tramp radius arms, and a Panhard rod.',
      'Braking: larger diameter ventilated front discs with spaced M16 calipers (upgraded from stock 244 mm solid front discs and 203 mm rear drums).',
    ],
  },
  {
    group: 'Interior Trim & Instrumentation',
    items: [
      'Seating: Scheel or Recaro rally bucket seats (German Spezial featured distinct RS-badged seat trim).',
      'Cockpit Controls: 3-spoke leather RS steering wheel and centre console auxiliary gauges.',
    ],
  },
];

export const EscortMk2ReferenceDocsPanel: React.FC = () => {
  const [activeDoc, setActiveDoc] = useState<DocTab>('rally-prep');
  const [imgZoom, setImgZoom] = useState(1);
  const [partQuery, setPartQuery] = useState('');
  const [panelGen, setPanelGen] = useState<'mk2' | 'mk1'>('mk2');

  const [rallyPdfPage, setRallyPdfPage] = useState(1);
  const [magnumPdfPage, setMagnumPdfPage] = useState(1);
  const [sierraPdfPage, setSierraPdfPage] = useState(1);

  const [archiveCategory, setArchiveCategory] = useState<ArchiveCategory>('all');
  const [archiveQuery, setArchiveQuery] = useState('');
  const [selectedArchiveId, setSelectedArchiveId] = useState<string>(ARCHIVE_ITEMS[0].id);
  const [archiveZoom, setArchiveZoom] = useState(1);

  const strut = useMemo(() => getEscortMk2StrutTowerGeometry(), []);
  const diagonals = useMemo(() => getEscortMk2JigCheckDiagonals(), []);
  const gr4Compliance = useMemo(() => getEscortMk2Group4EnvelopeCompliance(), []);

  const filteredPanels = useMemo(() => {
    const source = panelGen === 'mk1' ? ESCORT_MK1_MAGNUM_PANELS : ESCORT_MK2_MAGNUM_PANELS;
    const q = partQuery.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (p) =>
        p.partNumber.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.zone.toLowerCase().includes(q)
    );
  }, [partQuery, panelGen]);

  const filteredArchive = useMemo(() => {
    const q = archiveQuery.trim().toLowerCase();
    return ARCHIVE_ITEMS.filter((item) => {
      if (archiveCategory !== 'all' && item.category !== archiveCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.sourceNote.toLowerCase().includes(q)
      );
    });
  }, [archiveCategory, archiveQuery]);

  const activeArchiveItem = useMemo(
    () =>
      filteredArchive.find((item) => item.id === selectedArchiveId) ??
      filteredArchive[0] ??
      ARCHIVE_ITEMS[0],
    [filteredArchive, selectedArchiveId]
  );

  return (
    <div className="space-y-4">
      {/* Header Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-slate-900 font-semibold text-base">
            <BookOpen className="w-4 h-4 text-sky-700" />
            <span>Escort Mk1/Mk2 Complete Reference Library — Books, Brochures &amp; Scans</span>
          </div>
          <p className="text-xs text-slate-600">
            Boreham Ford Escort Rally Preparation (151 pp.) · Magnum Classic Ford Panels Vol. 1 (56 pp.) · Haynes Ford Sierra Manual · Ford Section 44-9 · Series X / Zakspeed · {ARCHIVE_ITEMS.length} Technical Scans &amp; Panel Photos
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportEscortMk2JigCheckPDF}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Jig Check Sheet (.pdf)</span>
          </button>
          <a
            href={RALLY_PREP_PDF_SRC}
            download="Ford-Escort-Rally-Preparation.pdf"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100 transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Rally Prep (151 pp.)</span>
          </a>
          <a
            href={MAGNUM_BROCHURE_PDF_SRC}
            download="Magnum-Classic-Ford-Brochure.pdf"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Magnum (56 pp.)</span>
          </a>
          <a
            href={HAYNES_SIERRA_PDF_SRC}
            download="Haynes-Ford-Sierra-Service-And-Repair-Manual.pdf"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Haynes Sierra (.pdf)</span>
          </a>
        </div>
      </div>

      {/* Document Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        {(
          [
            { id: 'rally-prep', label: 'Ford Escort Rally Prep (151 pp. PDF)' },
            { id: 'ford-44-9', label: 'Ford Manual Section 44-9' },
            { id: 'msuk-gr4-279', label: 'FIA Gr.4 / MSUK Drawing 279' },
            { id: 'magnum-brochure', label: 'Magnum Panels Brochure (56 pp. PDF)' },
            { id: 'haynes-sierra', label: 'Haynes Ford Sierra Manual (PDF)' },
            { id: 'series-x', label: 'Series X ("X-Pack") & Zakspeed' },
            { id: 'scan-archive', label: `Scans & Panel Photos (${ARCHIVE_ITEMS.length})` },
          ] as Array<{ id: DocTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveDoc(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
              activeDoc === tab.id
                ? 'bg-sky-700 border-sky-700 text-white'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: FORD ESCORT RALLY PREPARATION MANUAL (COMPLETE 151 PAGES) */}
      {activeDoc === 'rally-prep' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Ford Escort Rally Preparation — Complete Original Boreham Manual (151 Pages)
                </div>
                <div className="text-[11px] text-slate-500">
                  Charles Reynolds, Mick Jones &amp; Henry Inurrieta · Ford Competitions Department, Boreham · Full clubman / works preparation manual
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-mono text-slate-600 px-2 py-0.5 bg-white border border-slate-200 rounded">
                  PDF Page {rallyPdfPage} / 151
                </span>
                <a
                  href={RALLY_PREP_PDF_SRC}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open Full Tab</span>
                </a>
                <a
                  href={RALLY_PREP_PDF_SRC}
                  download="Ford-Escort-Rally-Preparation.pdf"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                >
                  <Download className="w-3 h-3" />
                  <span>Download Full PDF</span>
                </a>
              </div>
            </div>

            {/* Chapter Quick-Jump Bar */}
            <div className="px-4 py-2.5 bg-slate-50/60 border-b border-slate-200">
              <div className="text-[11px] font-semibold text-slate-600 mb-1.5">
                Jump directly to chapter / blueprint page:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {RALLY_PREP_BOOKMARKS.map((bm) => (
                  <button
                    key={bm.page}
                    type="button"
                    onClick={() => setRallyPdfPage(bm.page)}
                    className={`px-2 py-1 text-[11px] rounded border cursor-pointer transition-colors ${
                      rallyPdfPage === bm.page
                        ? 'bg-sky-700 border-sky-700 text-white font-medium'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {bm.label}
                  </button>
                ))}
              </div>
            </div>

            <iframe
              key={`rally-prep-p${rallyPdfPage}`}
              title="Ford Escort Rally Preparation Manual — Complete 151-Page PDF"
              src={`${RALLY_PREP_PDF_SRC}#page=${rallyPdfPage}`}
              className="w-full h-[760px] bg-slate-100 border-0"
            />
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600">
              Complete 151-page unaltered manual supplied by the user. All Phase 1 front-end reinforcements in the 3D solid shell (Type 49 strut reinforcement kit, 16 swg bulkhead-to-rail gussets, 905 0562 Works strut brace, radiator saddle/fillets, 905 1304 double-width ARB rail reinforcement, and §10.3 front chassis skids) are taken directly from Chapters 1, 4 &amp; 10.
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FORD WORKSHOP MANUAL SECTION 44-9 */}
      {activeDoc === 'ford-44-9' && (
        <div className="space-y-4">
          {/* Manual Scan Viewer */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-800">
                Original Manual Scan — Escort &apos;75 Onwards: Frame Dimensions (Nov 1974)
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setImgZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                  className="inline-flex items-center justify-center p-1.5 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                  aria-label="Zoom out manual scan"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono tabular-nums text-slate-600 w-12 text-center">
                  {Math.round(imgZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setImgZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                  className="inline-flex items-center justify-center p-1.5 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                  aria-label="Zoom in manual scan"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setImgZoom(1)}
                  className="inline-flex items-center justify-center p-1.5 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                  aria-label="Reset manual scan zoom"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <a
                  href={FORD_MANUAL_IMG_SRC}
                  download="Ford-Escort-Mk2-Section-44-9-Frame-Dimensions.png"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                >
                  <Download className="w-3 h-3" />
                  <span>PNG</span>
                </a>
              </div>
            </div>
            <div className="p-3 overflow-auto max-h-[620px] bg-slate-100">
              <img
                src={FORD_MANUAL_IMG_SRC}
                alt="Ford Workshop Manual Escort '75 Onwards Section 44-9 Frame Dimensions (November 1974)"
                className="mx-auto block rounded shadow-sm bg-white transition-[width] duration-150"
                style={{ width: `${Math.round(imgZoom * 100)}%`, maxWidth: 'none' }}
              />
            </div>
          </div>

          {/* Extracted Factory Datums + Section A-A Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
                Extracted Factory Frame Dimensions &amp; Tolerances (mm)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="text-left py-2 px-3 font-medium">Datum Dimension</th>
                      <th className="text-center py-2 px-2 font-medium">View</th>
                      <th className="text-right py-2 px-3 font-medium">Nominal</th>
                      <th className="text-center py-2 px-3 font-medium">Tol (±)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {ESCORT_MK2_DATUM_TABLE.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-1.5 px-3 text-slate-800">
                          {row.label}
                          {row.binderConfirmed ? ' *' : ''}
                          {row.note ? (
                            <span className="text-[10.5px] text-slate-500 ml-1">({row.note})</span>
                          ) : null}
                        </td>
                        <td className="py-1.5 px-2 text-center text-slate-500">
                          {row.view === 'section-a-a'
                            ? 'Sec A-A'
                            : row.view === 'plan'
                              ? 'Plan'
                              : 'Side'}
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono font-medium text-slate-900">
                          {row.unit === 'deg'
                            ? `${row.valueMm.toFixed(2)}°`
                            : `${row.valueMm.toFixed(row.valueMm % 1 === 0 ? 1 : 2)} mm`}
                        </td>
                        <td className="py-1.5 px-3 text-center font-mono text-slate-600">
                          {row.unit === 'deg' ? '—' : `±${row.toleranceMm.toFixed(1)}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600">
                * Binder-confirmed digits (2248.25, 946.2, 1154.95 mm) cross-checked against printed manual copy.
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="text-xs font-semibold text-slate-800">
                  Section A-A — Front Strut Towers
                </div>
                <div className="space-y-1.5 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Top centre-to-centre</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {strut.topWidthMm.toFixed(1)} ±0 mm
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Tower inclination</span>
                    <span className="font-mono font-semibold text-slate-900">
                      9°15&apos; ({strut.inclinationDeg.toFixed(2)}°)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Top height above Datum O</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {strut.heightAboveDatumOMm.toFixed(2)} ±3.0 mm
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-1.5">
                    <span className="text-slate-600">Projected width @ Datum O</span>
                    <span className="font-mono font-semibold text-sky-700">
                      {strut.projectedWidthAtDatumOMm.toFixed(1)} mm
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
                  Calculated Twist-Check Diagonals
                </div>
                <div className="p-3 space-y-2 text-[11px] tabular-nums">
                  {diagonals.map((d) => (
                    <div key={d.id} className="flex items-start justify-between gap-2">
                      <span className="text-slate-700 leading-tight">{d.label}</span>
                      <span className="font-mono font-semibold text-slate-900 shrink-0">
                        {d.nominalMm.toFixed(1)} mm
                      </span>
                    </div>
                  ))}
                  <p className="text-[10.5px] text-slate-500 border-t border-slate-100 pt-2">
                    Derived mathematically from Section 44-9 nominal X/Y/Z coordinates (not printed in manual). LH→RH and RH→LH should match within ≤3 mm.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FIA GR.4 / MSUK DRAWING 279 */}
      {activeDoc === 'msuk-gr4-279' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-800">
                Group 4 Floorpan &amp; Tunnel Maximum Cutout Envelopes (Drawing 279-1 / 279-2)
              </div>
              <span className="text-[11px] font-mono text-emerald-700">
                Overlaid in 3D X-Ray Mode
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-2 px-3 font-medium">Component</th>
                    <th className="text-left py-2 px-3 font-medium">Maximum Allowed Envelope</th>
                    <th className="text-left py-2 px-3 font-medium">Datum &amp; Reference</th>
                    <th className="text-right py-2 px-3 font-medium">Rule</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ESCORT_MK2_GR4_ENVELOPE_TABLE.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                        {row.component}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-800">{row.maxEnvelope}</td>
                      <td className="py-2 px-3 text-slate-600">{row.datumReference}</td>
                      <td className="py-2 px-3 text-right font-mono text-[11px] text-sky-700 whitespace-nowrap">
                        {row.regulation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600">
              Source: {ESCORT_MK2_GR4_MSUK_279.sourceTitle}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
                Active 3D Model Compliance vs Drawing 279-1 / 279-2
              </div>
              <div className="p-3 space-y-2 text-xs tabular-nums">
                {gr4Compliance.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 py-1 border-b border-slate-100 last:border-0"
                  >
                    <div>
                      <div className="font-medium text-slate-800 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{item.label}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Limit: <span className="font-mono">{item.limitSpec}</span>
                      </div>
                    </div>
                    <div className="text-right font-mono font-semibold text-slate-900 shrink-0">
                      {item.modeledSpec}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5 text-xs tabular-nums">
              <div className="font-semibold text-slate-800">
                Body Widths, Rear Turrets &amp; Atlas Axle Casing Reference
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">Standard Mk2 Steel Shell Width</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {ESCORT_MK2_GR4_MSUK_279.standardBodyWidthMm} mm (62.8&quot;)
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">FIA Group 4 Wide-Arch Width</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {ESCORT_MK2_GR4_MSUK_279.group4TarmacWidthMm} mm (66.9&quot;)
                  </span>
                </div>
                <div className="flex justify-between gap-2 border-t border-slate-100 pt-1.5">
                  <span className="text-slate-600">Baby Atlas (Un-arched / English width)</span>
                  <span className="font-mono font-semibold text-slate-900">
                    48.5&quot; ({ESCORT_MK2_GR4_MSUK_279.atlasBabyWidthMm} mm)
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">Narrow Atlas (Forest arches / deep-dish 8–9J)</span>
                  <span className="font-mono font-semibold text-sky-700">
                    50.0&quot; ({ESCORT_MK2_GR4_MSUK_279.atlasNarrowWidthMm} mm)
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">Standard Capri Atlas (Tarmac arches)</span>
                  <span className="font-mono font-semibold text-slate-900">
                    52.0&quot; ({ESCORT_MK2_GR4_MSUK_279.atlasCapriWidthMm} mm)
                  </span>
                </div>
                <div className="flex justify-between gap-2 border-t border-slate-100 pt-1.5">
                  <span className="text-slate-600">Rear Shock Turrets (1975–76 vs Later RS1800)</span>
                  <span className="font-mono text-slate-800">
                    Square Box vs Ø{ESCORT_MK2_GR4_MSUK_279.roundTurretDiaMinMm}–{ESCORT_MK2_GR4_MSUK_279.roundTurretDiaMaxMm} mm Round
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MAGNUM CLASSIC FORD BROCHURE (COMPLETE 56 PAGES) */}
      {activeDoc === 'magnum-brochure' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-800">
                Magnum Classic Ford Replacement Panels Vol. 1 — Complete 56-Page Brochure
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <a
                  href={MAGNUM_ESCORT_CATALOG_URLS.mk1}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Mk1 Online</span>
                </a>
                <a
                  href={MAGNUM_ESCORT_CATALOG_URLS.mk2}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Mk2 Online</span>
                </a>
                <a
                  href={MAGNUM_BROCHURE_PDF_SRC}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open Full Tab</span>
                </a>
                <a
                  href={MAGNUM_BROCHURE_PDF_SRC}
                  download="Magnum-Classic-Ford-Brochure.pdf"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                >
                  <Download className="w-3 h-3" />
                  <span>Download PDF</span>
                </a>
              </div>
            </div>

            <div className="px-4 py-2 bg-slate-50/60 border-b border-slate-200 flex flex-wrap gap-1.5">
              {MAGNUM_BOOKMARKS.map((bm) => (
                <button
                  key={bm.page}
                  type="button"
                  onClick={() => setMagnumPdfPage(bm.page)}
                  className={`px-2 py-1 text-[11px] rounded border cursor-pointer transition-colors ${
                    magnumPdfPage === bm.page
                      ? 'bg-sky-700 border-sky-700 text-white font-medium'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {bm.label}
                </button>
              ))}
            </div>

            <iframe
              key={`magnum-p${magnumPdfPage}`}
              title="Magnum Classic Ford Replacement Panels Brochure PDF"
              src={`${MAGNUM_BROCHURE_PDF_SRC}#page=${magnumPdfPage}`}
              className="w-full h-[680px] bg-slate-100 border-0"
            />
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600">
              Visual &amp; part-number reference only — contains no scale drawings or millimetre CAD tolerances. Key Escort Mk2 pages: pp. 24–39 (chassis p. 20 &amp; p. 37, RS2000 p. 40).
            </div>
          </div>

          {/* Searchable Escort Mk2 / Mk1 Part Number Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="text-xs font-semibold text-slate-800">
                  Escort {panelGen === 'mk1' ? 'Mk1 (1968–75)' : 'Mk2 (1975–80)'} Panel Part-Number Cross-Reference
                </div>
                <div className="inline-flex rounded border border-slate-300 overflow-hidden text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPanelGen('mk2')}
                    className={`px-2 py-0.5 font-medium cursor-pointer ${
                      panelGen === 'mk2'
                        ? 'bg-sky-700 text-white'
                        : 'bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    Mk2
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanelGen('mk1')}
                    className={`px-2 py-0.5 font-medium cursor-pointer border-l border-slate-300 ${
                      panelGen === 'mk1'
                        ? 'bg-sky-700 text-white'
                        : 'bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    Mk1
                  </button>
                </div>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={partQuery}
                  onChange={(e) => setPartQuery(e.target.value)}
                  placeholder="Filter part no. or panel..."
                  className="pl-8 pr-3 py-1 text-xs rounded-md border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-2 px-3 font-medium">Part No.</th>
                    <th className="text-left py-2 px-3 font-medium">Panel Description</th>
                    <th className="text-center py-2 px-3 font-medium">Zone</th>
                    <th className="text-center py-2 px-3 font-medium">Source / Page</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPanels.map((p) => (
                    <tr key={p.partNumber} className="hover:bg-slate-50/70">
                      <td className="py-1.5 px-3 font-mono font-semibold text-sky-700 whitespace-nowrap">
                        {p.partNumber}
                      </td>
                      <td className="py-1.5 px-3 text-slate-800">{p.name}</td>
                      <td className="py-1.5 px-3 text-center text-slate-500">{p.zone}</td>
                      <td className="py-1.5 px-3 text-center font-mono text-slate-600">
                        {p.brochurePage ? `p.${p.brochurePage}` : 'Online'}
                      </td>
                    </tr>
                  ))}
                  {filteredPanels.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-slate-500">
                        No matching Escort {panelGen === 'mk1' ? 'Mk1' : 'Mk2'} panels for &ldquo;{partQuery}&rdquo;.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: HAYNES FORD SIERRA SERVICE & REPAIR MANUAL (COMPLETE PDF) */}
      {activeDoc === 'haynes-sierra' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Haynes Ford Sierra Service &amp; Repair Manual — Complete Uploaded PDF
                </div>
                <div className="text-[11px] text-slate-500">
                  SOHC &ldquo;Pinto&rdquo; 1.3 / 1.6 / 1.8 / 2.0 engine tolerances, Weber 32/36 DGAV, Type 9 5-speed gearbox &amp; donor driveline reference (see also Ref 57 for extracted data tables)
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <a
                  href={HAYNES_SIERRA_PDF_SRC}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open Full Tab</span>
                </a>
                <a
                  href={HAYNES_SIERRA_PDF_SRC}
                  download="Haynes-Ford-Sierra-Service-And-Repair-Manual.pdf"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                >
                  <Download className="w-3 h-3" />
                  <span>Download Full PDF</span>
                </a>
              </div>
            </div>

            <div className="px-4 py-2 bg-slate-50/60 border-b border-slate-200 flex flex-wrap gap-1.5">
              {HAYNES_SIERRA_BOOKMARKS.map((bm) => (
                <button
                  key={bm.page}
                  type="button"
                  onClick={() => setSierraPdfPage(bm.page)}
                  className={`px-2 py-1 text-[11px] rounded border cursor-pointer transition-colors ${
                    sierraPdfPage === bm.page
                      ? 'bg-sky-700 border-sky-700 text-white font-medium'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {bm.label}
                </button>
              ))}
            </div>

            <iframe
              key={`haynes-sierra-p${sierraPdfPage}`}
              title="Haynes Ford Sierra Service and Repair Manual PDF"
              src={`${HAYNES_SIERRA_PDF_SRC}#page=${sierraPdfPage}`}
              className="w-full h-[760px] bg-slate-100 border-0"
            />
          </div>
        </div>
      )}

      {/* TAB 6: FORD RALLYE SPORT SERIES X ("X-PACK") & GERMAN ZAKSPEED "SPEZIAL" */}
      {activeDoc === 'series-x' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
              <Layers className="w-4 h-4 text-sky-700" />
              <span>Ford Rallye Sport &ldquo;Series X&rdquo; (X-Pack) &amp; German Group 1/2 Zakspeed &ldquo;Spezial&rdquo; Catalogue Reference</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Structured as Ford&apos;s modular dealer-installed Rallye Sport &ldquo;Series X&rdquo; catalogue alongside the wider German Group 1/2 Zakspeed &ldquo;Spezial&rdquo; specification. Buyers ordered Series X hardware individually at RS dealers rather than as a single fixed body kit.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Base RS2000 Factory Reference Dimensions */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
                1. Base 2-Door Escort Mk2 RS2000 Factory Reference Dimensions
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="text-left py-2 px-3 font-medium">Parameter</th>
                      <th className="text-right py-2 px-3 font-medium">Factory Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {SERIES_X_BASE_SPECS.map((row) => (
                      <tr key={row.label} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3">
                          <div className="font-medium text-slate-800">{row.label}</div>
                          <div className="text-[11px] text-slate-500">{row.note}</div>
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-semibold text-slate-900 whitespace-nowrap align-top">
                          {row.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Period 1970s RS Wheels, Tyres & Hardware */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
                2. Period-Correct 1970s Ford RS Wheel, Tyre &amp; Calibration Part Numbers
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="text-left py-2 px-3 font-medium">RS Part No.</th>
                      <th className="text-left py-2 px-3 font-medium">Component &amp; Pairing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {SERIES_X_WHEELS_PARTS.map((row) => (
                      <tr key={row.partNo} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 font-mono font-semibold text-sky-700 whitespace-nowrap align-top">
                          {row.partNo}
                        </td>
                        <td className="py-2 px-3">
                          <div className="font-medium text-slate-900">{row.item}</div>
                          <div className="text-[11px] text-slate-700">Pairing: {row.pairing}</div>
                          <div className="text-[10.5px] text-slate-500">{row.notes}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Modular Aero, Engine, Suspension, Brakes & Interior */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {SERIES_X_UPGRADE_GROUPS.map((section) => (
              <div key={section.group} className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
                  {section.group}
                </div>
                <ul className="p-4 space-y-2 text-xs text-slate-700 list-disc pl-8">
                  {section.items.map((item) => (
                    <li key={item} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-[11px] text-slate-600">
            Primary archival sources cited: FIA Historic Database (Ford Escort RS2000 Homologation File, 1975–1978 extensions) and 1979 Ford Rallye Sport Series X Brochure (Motomobil archive).
          </div>
        </div>
      )}

      {/* TAB 7: COMPLETE UPLOADED SCANS, BLUEPRINTS & PANEL PHOTO ARCHIVE */}
      {activeDoc === 'scan-archive' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${ARCHIVE_ITEMS.length})` },
                  {
                    id: 'blueprints',
                    label: `Blueprints & Manuals (${ARCHIVE_ITEMS.filter((i) => i.category === 'blueprints').length})`,
                  },
                  {
                    id: 'panels',
                    label: `Pressings & Body Panels (${ARCHIVE_ITEMS.filter((i) => i.category === 'panels').length})`,
                  },
                  {
                    id: 'aero',
                    label: `Aero & Reference Cars (${ARCHIVE_ITEMS.filter((i) => i.category === 'aero').length})`,
                  },
                ] as Array<{ id: ArchiveCategory; label: string }>
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setArchiveCategory(cat.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded border cursor-pointer transition-colors ${
                    archiveCategory === cat.id
                      ? 'bg-sky-700 border-sky-700 text-white'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={archiveQuery}
                onChange={(e) => setArchiveQuery(e.target.value)}
                placeholder="Filter scans or panels..."
                className="pl-8 pr-3 py-1 text-xs rounded-md border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-500 w-full md:w-60"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left Thumbnail / Document List */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <Images className="w-3.5 h-3.5 text-sky-700" />
                <span>Uploaded Drawings &amp; Photos ({filteredArchive.length})</span>
              </div>
              <div className="max-h-[640px] overflow-y-auto divide-y divide-slate-100">
                {filteredArchive.map((item) => {
                  const isSelected = activeArchiveItem.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedArchiveId(item.id);
                        setArchiveZoom(1);
                      }}
                      className={`w-full text-left p-2.5 flex items-center gap-2.5 cursor-pointer transition-colors ${
                        isSelected ? 'bg-sky-50 border-l-2 border-l-sky-700' : 'hover:bg-slate-50'
                      }`}
                    >
                      <img
                        src={item.src}
                        alt={item.title}
                        loading="lazy"
                        className="w-14 h-11 object-contain bg-slate-100 border border-slate-200 rounded shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-900 line-clamp-2 leading-snug">
                          {item.title}
                        </div>
                        <div className="text-[10.5px] text-slate-500 truncate mt-0.5">
                          {item.sourceNote}
                        </div>
                      </div>
                    </button>
                  );
                })}
                {filteredArchive.length === 0 && (
                  <div className="p-6 text-center text-xs text-slate-500">
                    No matching drawings or photos for &ldquo;{archiveQuery}&rdquo;.
                  </div>
                )}
              </div>
            </div>

            {/* Right High-Res Zoomable Viewer */}
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900">
                    {activeArchiveItem.title}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {activeArchiveItem.subtitle}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setArchiveZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                    className="inline-flex items-center justify-center p-1.5 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                    aria-label="Zoom out archive image"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-mono tabular-nums text-slate-600 w-12 text-center">
                    {Math.round(archiveZoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setArchiveZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                    className="inline-flex items-center justify-center p-1.5 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                    aria-label="Zoom in archive image"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setArchiveZoom(1)}
                    className="inline-flex items-center justify-center p-1.5 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                    aria-label="Reset archive image zoom"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={activeArchiveItem.src}
                    download={activeArchiveItem.downloadName}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download</span>
                  </a>
                </div>
              </div>
              <div className="p-4 overflow-auto max-h-[600px] min-h-[420px] bg-slate-100 flex-1">
                <img
                  src={activeArchiveItem.src}
                  alt={activeArchiveItem.title}
                  className="mx-auto block rounded shadow-sm bg-white transition-[width] duration-150"
                  style={{ width: `${Math.round(archiveZoom * 100)}%`, maxWidth: 'none' }}
                />
              </div>
              <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600 flex items-center justify-between">
                <span>Source: {activeArchiveItem.sourceNote}</span>
                <span className="font-mono text-slate-500">{activeArchiveItem.downloadName}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/*
 * AUTOSPHERE — vehicle specifications
 * -----------------------------------
 * window.VEHICLE_SPECS[<exact .glb file name>] = { ... }   (load after models.js, before app.js)
 *
 * These are the real-world specifications of each vehicle, kept apart from the 3D-asset statistics
 * (triangles, meshes, file size) that the viewer measures itself.
 *
 * DATA RULES
 *  - Only manufacturer-published figures (or the governing series' regulations for race cars).
 *  - A value that is not published is left OUT. The viewer then shows "Not officially published";
 *    "Not applicable" is shown only where a field cannot apply (e.g. cylinders on an electric car).
 *  - hp, PS and kW are different units and are stored separately, exactly as published:
 *      power_ps  metric horsepower (PS / CV / ch)     power_hp  SAE / mechanical horsepower (hp / bhp)
 *      power_kw  kilowatts
 *    The viewer converts between them for display and marks converted values as such.
 *  - Film cars, game cars, widebody kits and tuner builds are NOT given made-up figures. Where the
 *    underlying production car is clear, its factory figures are used with basis 'base-model' and
 *    the note says so. Where it isn't (several engines or generations possible), basis is
 *    'unidentified' and only facts common to every variant are listed.
 *  - Manufacturer claims that were never independently verified use basis 'claimed'.
 *
 * FIELDS (all optional)
 *  variant, status, basis ('official' | 'base-model' | 'race' | 'claimed' | 'concept' | 'unidentified' | 'fictional'),
 *  powertrain ('ICE' | 'Hybrid' | 'Plug-in hybrid' | 'Electric' | 'Fuel cell' | 'Range extender'),
 *  engine, displacement_cc, cylinders, aspiration, motors, fuel,
 *  power_ps | power_hp | power_kw, power_rpm, power_q,   torque_nm | torque_lbft (as published), torque_rpm, torque_q,
 *  zero_100 (s), zero_100_q, zero_60 (s, mph), top_kmh, top_q, top_note,
 *  transmission, gears, drivetrain, weight_kg, weight_type, length_mm, width_mm, height_mm, wheelbase_mm,
 *  battery_kwh, range_km, range_cycle, production, series, note,
 *  wiki (English Wikipedia article title used as the reference link).
 *  *_q is a qualifier for the published figure: '<' (under), '>' (over), '≥' (at least), '≤' (up to), '≈' (about).
 *
 * Run index.html?speccheck to list every vehicle with missing key fields.
 */
window.VEHICLE_SPECS = {

  /* ===================================================== HYPERCARS */
  '2014_ferrari_laferrari.glb': {
    variant: 'LaFerrari (F150)', status: 'Limited production — 499 coupés', basis: 'official',
    powertrain: 'Hybrid', engine: '6.3 L naturally aspirated V12 + HY-KERS electric motor', displacement_cc: 6262, cylinders: 'V12',
    aspiration: 'Naturally aspirated', motors: 'One electric motor (HY-KERS), 120 kW', fuel: 'Petrol',
    power_ps: 963, power_kw: 708, power_note: '800 CV from the V12 at 9,000 rpm plus 163 CV electric',
    torque_nm: 900, torque_q: '>', zero_100: 3.0, zero_100_q: '<', top_kmh: 350, top_q: '>',
    transmission: '7-speed dual-clutch', gears: 7, drivetrain: 'RWD', weight_kg: 1255, weight_type: 'dry',
    length_mm: 4702, width_mm: 1992, height_mm: 1116, wheelbase_mm: 2650, production: '499 units', wiki: 'LaFerrari'
  },
  '2014_lamborghini_veneno_roadster.glb': {
    variant: 'Veneno Roadster', status: 'Limited production — 9 units', basis: 'official',
    powertrain: 'ICE', engine: '6.5 L naturally aspirated V12', displacement_cc: 6498, cylinders: 'V12', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 750, power_kw: 552, power_rpm: 8400, torque_nm: 690, torque_rpm: '5,500',
    zero_100: 2.9, top_kmh: 355, transmission: '7-speed ISR automated manual', gears: 7, drivetrain: 'AWD',
    weight_kg: 1490, weight_type: 'dry', production: '9 units', wiki: 'Lamborghini Veneno'
  },
  '2020_koenigsegg_jesko.glb': {
    variant: 'Jesko (Attack)', status: 'Limited production — 125 units (Jesko and Jesko Absolut)', basis: 'official',
    powertrain: 'ICE', engine: '5.1 L twin-turbocharged flat-plane V8', displacement_cc: 5065, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol / E85',
    power_hp: 1600, power_note: '1,600 hp on E85; 1,280 hp on regular petrol', torque_nm: 1500, torque_rpm: '5,100',
    transmission: '9-speed Light Speed Transmission (multi-clutch)', gears: 9, drivetrain: 'RWD', weight_kg: 1420, weight_type: 'kerb',
    length_mm: 4610, width_mm: 2030, height_mm: 1210, wheelbase_mm: 2700, production: '125 units', wiki: 'Koenigsegg Jesko'
  },
  '2021_bugatti_chiron_pur_sport.glb': {
    variant: 'Chiron Pur Sport', status: 'Limited production — 60 units', basis: 'official',
    powertrain: 'ICE', engine: '8.0 L quad-turbocharged W16', displacement_cc: 7993, cylinders: 'W16', aspiration: 'Quad-turbocharged', fuel: 'Petrol',
    power_ps: 1500, power_kw: 1103, power_rpm: 6700, torque_nm: 1600, torque_rpm: '2,000–6,000',
    zero_100: 2.3, top_kmh: 350, top_note: 'electronically limited',
    transmission: '7-speed dual-clutch', gears: 7, drivetrain: 'AWD', production: '60 units', wiki: 'Bugatti Chiron'
  },
  '2022_aston_martin_valkyrie_spider.glb': {
    variant: 'Valkyrie Spider', status: 'Limited production — 85 units', basis: 'official',
    powertrain: 'Hybrid', engine: '6.5 L naturally aspirated V12 (Cosworth) + electric motor', displacement_cc: 6500, cylinders: 'V12',
    aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 1155, power_hp: 1139, power_note: 'Combined; the V12 alone makes 1,000 PS at 10,500 rpm',
    torque_nm: 900, top_kmh: 350, top_note: 'roof on; 330 km/h with the roof removed',
    transmission: '7-speed single-clutch automated manual', gears: 7, drivetrain: 'RWD', production: '85 units', wiki: 'Aston Martin Valkyrie'
  },
  '2022_bugatti_chiron_super_sport.glb': {
    variant: 'Chiron Super Sport', status: 'Limited production', basis: 'official',
    powertrain: 'ICE', engine: '8.0 L quad-turbocharged W16', displacement_cc: 7993, cylinders: 'W16', aspiration: 'Quad-turbocharged', fuel: 'Petrol',
    power_ps: 1600, power_kw: 1177, power_rpm: 7050, torque_nm: 1600, torque_rpm: '2,250–7,000',
    zero_100: 2.4, top_kmh: 440, top_note: 'electronically limited',
    transmission: '7-speed dual-clutch', gears: 7, drivetrain: 'AWD', wiki: 'Bugatti Chiron'
  },
  '2026_bugatti_tourbillon.glb': {
    variant: 'Tourbillon', status: 'Limited production — 250 units', basis: 'official',
    powertrain: 'Plug-in hybrid', engine: '8.3 L naturally aspirated V16 (Cosworth) + three electric motors', displacement_cc: 8300, cylinders: 'V16',
    aspiration: 'Naturally aspirated', motors: 'Three electric motors (two front, one rear)', fuel: 'Petrol + electricity',
    power_ps: 1800, power_note: '1,000 PS from the V16 plus 800 PS electric',
    zero_100: 2.0, top_kmh: 445, top_note: 'with the Speed Key',
    transmission: '8-speed dual-clutch', gears: 8, drivetrain: 'AWD', battery_kwh: 25, range_km: 60, range_cycle: 'electric-only, manufacturer figure',
    production: '250 units', wiki: 'Bugatti Tourbillon'
  },
  '2009_bugatti_veyron_16.4.glb': {
    variant: 'Veyron 16.4', status: 'Production — 300 coupés', basis: 'official',
    powertrain: 'ICE', engine: '8.0 L quad-turbocharged W16', displacement_cc: 7993, cylinders: 'W16', aspiration: 'Quad-turbocharged', fuel: 'Petrol',
    power_ps: 1001, power_kw: 736, power_rpm: 6000, torque_nm: 1250, torque_rpm: '2,200–5,500',
    zero_100: 2.5, top_kmh: 407, transmission: '7-speed dual-clutch (DSG)', gears: 7, drivetrain: 'AWD',
    weight_kg: 1888, weight_type: 'kerb', length_mm: 4462, width_mm: 1998, height_mm: 1159, wheelbase_mm: 2710, production: '300 coupés', wiki: 'Bugatti Veyron'
  },
  '2013_pagani_zonda_revolucion.glb': {
    variant: 'Zonda Revolución', status: 'Track-only — 5 units', basis: 'official',
    powertrain: 'ICE', engine: '6.0 L naturally aspirated Mercedes-AMG V12', displacement_cc: 5987, cylinders: 'V12', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 800, power_rpm: 8000, torque_nm: 730, torque_rpm: '6,000', zero_100: 2.6, top_kmh: 350, top_q: '>',
    transmission: '6-speed sequential', gears: 6, drivetrain: 'RWD', weight_kg: 1070, weight_type: 'dry', production: '5 units', wiki: 'Pagani Zonda'
  },
  '2014_devel_sixteen_prototype.glb': {
    variant: 'Sixteen prototype (Dubai Motor Show 2013)', status: 'Prototype', basis: 'claimed',
    powertrain: 'ICE', engine: '12.3 L quad-turbocharged V16 (Steve Morris Engines)', displacement_cc: 12300, cylinders: 'V16', aspiration: 'Quad-turbocharged', fuel: 'Petrol',
    power_hp: 5007, power_note: 'Dyno figure released by the manufacturer; never independently verified',
    note: 'Devel\'s performance claims for the prototype have not been verified by any third party.', wiki: 'Devel Sixteen'
  },
  '2014_mclaren_p1_gtr_concept.glb': {
    variant: 'P1 GTR Design Concept', status: 'Concept (previewed the track-only P1 GTR)', basis: 'concept',
    powertrain: 'Hybrid', engine: '3.8 L twin-turbocharged V8 + electric motor (IPAS)', displacement_cc: 3799, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 1000, power_note: 'Target output announced for the production P1 GTR',
    transmission: '7-speed dual-clutch (SSG)', gears: 7, drivetrain: 'RWD', wiki: 'McLaren P1'
  },
  '2014_pagani_huayra.glb': {
    variant: 'Huayra coupé', status: 'Limited production — 100 coupés', basis: 'official',
    powertrain: 'ICE', engine: '6.0 L twin-turbocharged Mercedes-AMG M158 V12', displacement_cc: 5980, cylinders: 'V12', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 730, power_rpm: 5800, power_note: 'Pagani launch figure; later Pagani material quotes 740 PS', torque_nm: 1000, torque_rpm: '2,250–4,500',
    transmission: '7-speed single-clutch automated manual (Xtrac)', gears: 7, drivetrain: 'RWD', weight_kg: 1350, weight_type: 'dry',
    length_mm: 4605, width_mm: 2036, height_mm: 1169, wheelbase_mm: 2795, production: '100 coupés', wiki: 'Pagani Huayra'
  },
  '2015_ferrari_fxx_k.glb': {
    variant: 'FXX K', status: 'Track-only (Ferrari XX Programme)', basis: 'official',
    powertrain: 'Hybrid', engine: '6.3 L naturally aspirated V12 + HY-KERS', displacement_cc: 6262, cylinders: 'V12', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 1050, power_note: '860 CV from the V12 at 9,200 rpm plus 190 CV electric', torque_nm: 900, torque_q: '>',
    transmission: '7-speed dual-clutch', gears: 7, drivetrain: 'RWD', wiki: 'Ferrari FXX-K'
  },
  '2018_ferrari_fxx-k_evo.glb': {
    variant: 'FXX-K Evo', status: 'Track-only (Ferrari XX Programme)', basis: 'official',
    powertrain: 'Hybrid', engine: '6.3 L naturally aspirated V12 + HY-KERS', displacement_cc: 6262, cylinders: 'V12', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 1050, power_note: 'Combined output, unchanged from the FXX K', transmission: '7-speed dual-clutch', gears: 7, drivetrain: 'RWD',
    note: 'Aerodynamic evolution of the FXX K with substantially more downforce.', wiki: 'Ferrari FXX-K'
  },
  '2015_mclaren_p1_gtr_james_hunt_edition.glb': {
    variant: 'P1 GTR (James Hunt tribute livery)', status: 'Track-only', basis: 'official',
    powertrain: 'Hybrid', engine: '3.8 L twin-turbocharged V8 + electric motor (IPAS)', displacement_cc: 3799, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 1000, power_note: 'Combined output', transmission: '7-speed dual-clutch (SSG)', gears: 7, drivetrain: 'RWD',
    note: 'Livery honours James Hunt\'s 1976 championship McLaren M23.', wiki: 'McLaren P1'
  },
  '2019_automobili_pininfarina_battista.glb': {
    variant: 'Battista', status: 'Limited production — 150 units', basis: 'official',
    powertrain: 'Electric', motors: 'Four electric motors (one per wheel)', fuel: 'Electricity',
    power_kw: 1400, power_ps: 1900, torque_nm: 2340, zero_100: 2.0, zero_100_q: '<', top_kmh: 350,
    transmission: 'Single-speed (per axle)', drivetrain: 'AWD', battery_kwh: 120, range_km: 476, range_cycle: 'WLTP',
    production: '150 units', wiki: 'Pininfarina Battista'
  },
  '2020_apollo_intensa_emozione_orange_dragon.glb': {
    variant: 'Intensa Emozione (IE)', status: 'Limited production — 10 units', basis: 'official',
    powertrain: 'ICE', engine: '6.3 L naturally aspirated V12', displacement_cc: 6262, cylinders: 'V12', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 780, power_rpm: 8500, torque_nm: 760, torque_rpm: '6,000',
    transmission: '6-speed sequential (Hewland)', gears: 6, drivetrain: 'RWD', weight_kg: 1250, weight_type: 'dry', production: '10 units',
    note: '"Orange Dragon" refers to this car\'s livery.', wiki: 'Apollo Intensa Emozione'
  },
  '2020_lamborghini_sc20.glb': {
    variant: 'SC20', status: 'One-off (Squadra Corse)', basis: 'official',
    powertrain: 'ICE', engine: '6.5 L naturally aspirated V12', displacement_cc: 6498, cylinders: 'V12', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 770, power_rpm: 8500, torque_nm: 720, torque_rpm: '6,750',
    transmission: '7-speed ISR automated manual', gears: 7, drivetrain: 'AWD', production: 'One-off', wiki: 'Lamborghini Aventador'
  },
  '2020_lamborghini_sian_fkp_37_ad_personam.glb': {
    variant: 'Sián FKP 37', status: 'Limited production — 63 coupés', basis: 'official',
    powertrain: 'Hybrid', engine: '6.5 L naturally aspirated V12 + 48 V electric motor (supercapacitor)', displacement_cc: 6498, cylinders: 'V12',
    aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 819, power_kw: 602, power_note: '785 CV V12 plus 34 CV electric', zero_100: 2.8, zero_100_q: '<', top_kmh: 350, top_q: '>',
    transmission: '7-speed ISR automated manual', gears: 7, drivetrain: 'AWD', production: '63 coupés',
    note: 'Ad Personam is Lamborghini\'s personalisation programme; this car carries a bespoke specification.', wiki: 'Lamborghini Sián FKP 37'
  },
  '2021_czinger_21c.glb': {
    variant: '21C', status: 'Limited production — 80 units', basis: 'official',
    powertrain: 'Hybrid', engine: '2.88 L twin-turbocharged flat-plane V8 + two front electric motors', displacement_cc: 2880, cylinders: 'V8',
    aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_hp: 1250, power_note: 'Combined output at launch',
    transmission: '7-speed automated sequential', gears: 7, drivetrain: 'AWD', production: '80 units', wiki: 'Czinger 21C'
  },
  '2021_mclaren_sabre.glb': {
    variant: 'Sabre (MSO)', status: 'Limited production — 15 units', basis: 'official',
    powertrain: 'ICE', engine: '4.0 L twin-turbocharged V8', displacement_cc: 3994, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 824, torque_nm: 800, top_kmh: 351, transmission: '7-speed dual-clutch (SSG)', gears: 7, drivetrain: 'RWD',
    production: '15 units', wiki: 'McLaren Sabre'
  },
  '2021_pagani_zonda_revo_barchetta.glb': {
    variant: 'Zonda Revo Barchetta', status: 'Track-only — 3 units', basis: 'official',
    powertrain: 'ICE', engine: '6.0 L naturally aspirated Mercedes-AMG V12', displacement_cc: 5987, cylinders: 'V12', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 800, power_rpm: 8000, transmission: '6-speed sequential', gears: 6, drivetrain: 'RWD', production: '3 units', wiki: 'Pagani Zonda'
  },
  '2022_apollo_project_evo.glb': {
    variant: 'Project EVO', status: 'Limited production — 10 units', basis: 'official',
    powertrain: 'ICE', engine: '6.3 L naturally aspirated V12', displacement_cc: 6262, cylinders: 'V12', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    drivetrain: 'RWD', production: '10 units', wiki: 'Apollo Automobil'
  },
  '2022_devel_sixteen.glb': {
    variant: 'Sixteen', status: 'Not in series production', basis: 'claimed',
    powertrain: 'ICE', engine: '12.3 L quad-turbocharged V16 (flagship version)', displacement_cc: 12300, cylinders: 'V16', aspiration: 'Quad-turbocharged', fuel: 'Petrol',
    power_hp: 5007, power_note: 'Manufacturer claim for the V16; never independently verified',
    note: 'Devel has also announced V8 versions; which version this model depicts is not stated.', wiki: 'Devel Sixteen'
  },
  '2023_de_tomaso_p900.glb': {
    variant: 'P900', status: 'Track-only — 18 units', basis: 'official',
    powertrain: 'ICE', engine: '6.2 L naturally aspirated V12', displacement_cc: 6200, cylinders: 'V12', aspiration: 'Naturally aspirated', fuel: 'Synthetic fuel capable',
    power_hp: 900, power_q: '≈', power_rpm: 12300, power_note: 'Target output announced at launch',
    drivetrain: 'RWD', weight_kg: 900, weight_type: 'dry', production: '18 units', wiki: 'De Tomaso P72'
  },
  '2023_ford_gt_mk_iv.glb': {
    variant: 'GT Mk IV', status: 'Track-only — 67 units', basis: 'official',
    powertrain: 'ICE', engine: '3.5 L twin-turbocharged EcoBoost V6', displacement_cc: 3500, cylinders: 'V6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_hp: 800, power_q: '>', transmission: 'Ricardo transaxle', drivetrain: 'RWD', production: '67 units', wiki: 'Ford GT'
  },
  '2023_hennessey_venom_f5_revolution_coupe.glb': {
    variant: 'Venom F5 Revolution Coupe', status: 'Limited production — 24 units', basis: 'official',
    powertrain: 'ICE', engine: '6.6 L twin-turbocharged "Fury" V8', displacement_cc: 6600, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_hp: 1817, power_rpm: 8000, torque_lbft: 1617, torque_rpm: '5,500',
    transmission: '7-speed single-clutch automated manual', gears: 7, drivetrain: 'RWD', production: '24 units', wiki: 'Hennessey Venom F5'
  },
  '2023_mclaren_solus_gt.glb': {
    variant: 'Solus GT', status: 'Track-only — 25 units', basis: 'official',
    powertrain: 'ICE', engine: '5.2 L naturally aspirated V10', displacement_cc: 5200, cylinders: 'V10', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 840, power_rpm: 10000, torque_nm: 650, zero_100: 2.5, zero_100_q: '<', top_kmh: 320, top_q: '>',
    transmission: '7-speed sequential', gears: 7, drivetrain: 'RWD', production: '25 units', wiki: 'McLaren Solus GT'
  },
  '2023_ssc_tuatara_striker.glb': {
    variant: 'Tuatara Striker', status: 'Limited production', basis: 'official',
    powertrain: 'ICE', engine: '5.9 L twin-turbocharged flat-plane V8', displacement_cc: 5900, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol / E85',
    power_hp: 1750, power_note: '1,750 hp on E85; 1,350 hp on 91-octane petrol',
    transmission: '7-speed automated manual (Automac)', gears: 7, drivetrain: 'RWD', wiki: 'SSC Tuatara'
  },
  '2025_aston_martin_valiant.glb': {
    variant: 'Valiant', status: 'Limited production — 38 units', basis: 'official',
    powertrain: 'ICE', engine: '5.2 L twin-turbocharged V12', cylinders: 'V12', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 745, power_hp: 735, torque_nm: 753, transmission: '6-speed manual (Graziano)', gears: 6, drivetrain: 'RWD', production: '38 units',
    note: 'Track-focused derivative of the Valour, first shown at Goodwood in 2024.', wiki: 'Aston Martin Valour'
  },
  '2025_automobili_pininfarina_b95.glb': {
    variant: 'B95 Barchetta', status: 'Limited production — 10 units', basis: 'official',
    powertrain: 'Electric', motors: 'Four electric motors', fuel: 'Electricity',
    power_ps: 1900, torque_nm: 2340, zero_100: 2.0, zero_100_q: '<', top_kmh: 300, drivetrain: 'AWD', production: '10 units',
    wiki: 'Pininfarina Battista'
  },
  '2025_koenigsegg_gemera.glb': {
    variant: 'Gemera HV8', status: 'Limited production', basis: 'official',
    powertrain: 'Plug-in hybrid', engine: '5.0 L twin-turbocharged V8 + "Dark Matter" electric motor', displacement_cc: 5000, cylinders: 'V8',
    aspiration: 'Twin-turbocharged', fuel: 'Petrol / E85',
    power_hp: 2300, power_note: 'Combined output of the HV8 version', torque_nm: 2750, drivetrain: 'AWD',
    note: 'Four-seat "Mega-GT". The earlier three-cylinder TFG version was rated at 1,700 hp.', wiki: 'Koenigsegg Gemera'
  },
  '2025_pagani_huayra_r_20th_asphalt_anniversary.glb': {
    variant: 'Huayra R (Asphalt anniversary livery)', status: 'Track-only — 30 units (Huayra R)', basis: 'base-model',
    powertrain: 'ICE', engine: '6.0 L naturally aspirated V12 (Pagani V12-R)', displacement_cc: 5983, cylinders: 'V12', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 850, power_rpm: 8250, torque_nm: 750, transmission: '6-speed sequential', gears: 6, drivetrain: 'RWD',
    weight_kg: 1050, weight_type: 'dry', production: '30 units',
    note: 'Game-livery version. Figures are Pagani\'s for the Huayra R track car.', wiki: 'Pagani Huayra'
  },
  '2025_pagani_huayra_r_evo_roadster.glb': {
    variant: 'Huayra R Evo Roadster', status: 'Track-only', basis: 'official',
    powertrain: 'ICE', engine: '6.0 L naturally aspirated V12 (Pagani V12-R Evo)', cylinders: 'V12', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 900, transmission: '6-speed sequential', gears: 6, drivetrain: 'RWD', wiki: 'Pagani Huayra'
  },
  '2026_aston_martin_valhalla.glb': {
    variant: 'Valhalla', status: 'Limited production — 999 units', basis: 'official',
    powertrain: 'Plug-in hybrid', engine: '4.0 L twin-turbocharged flat-plane V8 + three electric motors', displacement_cc: 3982, cylinders: 'V8',
    aspiration: 'Twin-turbocharged', fuel: 'Petrol + electricity',
    power_ps: 1079, power_hp: 1064, torque_nm: 1100, zero_100: 2.5, top_kmh: 350,
    transmission: '8-speed dual-clutch', gears: 8, drivetrain: 'AWD', weight_kg: 1655, weight_type: 'dry', range_km: 14, range_cycle: 'electric-only',
    production: '999 units', wiki: 'Aston Martin Valhalla'
  },
  'mercedes_amg_one.glb': {
    variant: 'Mercedes-AMG ONE', status: 'Limited production — 275 units', basis: 'official',
    powertrain: 'Plug-in hybrid', engine: '1.6 L turbocharged V6 (Formula One-derived) + four electric motors', displacement_cc: 1600, cylinders: 'V6',
    aspiration: 'Turbocharged (electrically assisted)', fuel: 'Petrol + electricity',
    power_ps: 1063, power_kw: 782, zero_100: 2.9, top_kmh: 352, top_note: 'electronically limited',
    transmission: '7-speed automated manual', gears: 7, drivetrain: 'AWD', range_km: 18, range_cycle: 'electric-only, WLTP',
    production: '275 units', wiki: 'Mercedes-AMG One'
  },

  /* ===================================================== SUPERCARS */
  '2022_mclaren_765lt.glb': {
    variant: '765LT coupé', status: 'Limited production — 765 coupés', basis: 'official',
    powertrain: 'ICE', engine: '4.0 L twin-turbocharged V8 (M840T)', displacement_cc: 3994, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 765, power_rpm: 7500, torque_nm: 800, torque_rpm: '5,500', zero_100: 2.8, top_kmh: 330,
    transmission: '7-speed dual-clutch (SSG)', gears: 7, drivetrain: 'RWD', weight_kg: 1229, weight_type: 'dry (lightest)',
    length_mm: 4600, width_mm: 1930, height_mm: 1193, wheelbase_mm: 2670, production: '765 coupés', wiki: 'McLaren 720S'
  },
  'mclaren-765lt___with_windows__v2.glb': {
    variant: '765LT coupé', status: 'Limited production — 765 coupés', basis: 'official',
    powertrain: 'ICE', engine: '4.0 L twin-turbocharged V8 (M840T)', displacement_cc: 3994, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 765, power_rpm: 7500, torque_nm: 800, torque_rpm: '5,500', zero_100: 2.8, top_kmh: 330,
    transmission: '7-speed dual-clutch (SSG)', gears: 7, drivetrain: 'RWD', weight_kg: 1229, weight_type: 'dry (lightest)',
    length_mm: 4600, width_mm: 1930, height_mm: 1193, wheelbase_mm: 2670, production: '765 coupés', wiki: 'McLaren 720S'
  },
  '2024_byd_yangwang_u9.glb': {
    variant: 'Yangwang U9', status: 'Production', basis: 'official',
    powertrain: 'Electric', motors: 'Four electric motors (one per wheel)', fuel: 'Electricity',
    power_kw: 960, torque_nm: 1680, zero_100: 2.36, drivetrain: 'AWD', battery_kwh: 80, range_km: 465, range_cycle: 'CLTC', wiki: 'Yangwang U9'
  },
  '2025_ford_mustang_gtd.glb': {
    variant: 'Mustang GTD', status: 'Limited production', basis: 'official',
    powertrain: 'ICE', engine: '5.2 L supercharged V8', displacement_cc: 5163, cylinders: 'V8', aspiration: 'Supercharged', fuel: 'Petrol',
    power_hp: 815, torque_lbft: 664, top_kmh: 325, transmission: '8-speed dual-clutch rear transaxle', gears: 8, drivetrain: 'RWD', wiki: 'Ford Mustang GTD'
  },
  '1997_nissan_r390_gt1_road_car..glb': {
    variant: 'R390 GT1 road car', status: 'Homologation road car — one built', basis: 'official',
    powertrain: 'ICE', engine: '3.5 L twin-turbocharged V8 (VRH35L)', displacement_cc: 3495, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    drivetrain: 'RWD', production: 'One road car', note: 'Built to homologate the Le Mans GT1 race car.', wiki: 'Nissan R390 GT1'
  },
  '1998_toyota_gt-one_road_version_ts020.glb': {
    variant: 'GT-One road version (TS020)', status: 'Homologation road car — two built', basis: 'official',
    powertrain: 'ICE', engine: '3.6 L twin-turbocharged V8 (R36V)', displacement_cc: 3600, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    drivetrain: 'RWD', production: 'Two road cars', note: 'Road-legal version of Toyota\'s 1998–99 Le Mans GT1 car.', wiki: 'Toyota GT-One'
  },
  '2006_ford_gt_heritage_edition.glb': {
    variant: 'GT Heritage Edition (Gulf livery)', status: 'Production — 343 Heritage Editions', basis: 'official',
    powertrain: 'ICE', engine: '5.4 L supercharged V8', displacement_cc: 5409, cylinders: 'V8', aspiration: 'Supercharged', fuel: 'Petrol',
    power_hp: 550, power_rpm: 6500, torque_lbft: 500, torque_rpm: '3,750', top_kmh: 330,
    transmission: '6-speed manual', gears: 6, drivetrain: 'RWD', length_mm: 4643, width_mm: 1953, height_mm: 1125, wheelbase_mm: 2710,
    production: '343 units', wiki: 'Ford GT'
  },
  '2015_inferno_automobili_inferno_exotic_car.glb': {
    variant: 'Inferno', status: 'Concept / prototype', basis: 'concept',
    note: 'Mexican supercar project. No verified production specification has been published.'
  },
  '2016_rezvani_beast_x.glb': {
    variant: 'Beast X', status: 'Limited production', basis: 'official',
    powertrain: 'ICE', engine: '2.4 L twin-turbocharged inline-4', displacement_cc: 2400, cylinders: 'Inline-4', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_hp: 700, zero_60: 2.5, drivetrain: 'RWD', note: 'Built on the Ariel Atom chassis.', wiki: 'Rezvani Motors'
  },
  '2019_mclaren_720s_spider.glb': {
    variant: '720S Spider', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '4.0 L twin-turbocharged V8 (M840T)', displacement_cc: 3994, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 720, power_rpm: 7500, torque_nm: 770, torque_rpm: '5,500', zero_100: 2.9, top_kmh: 341, top_note: 'roof up',
    transmission: '7-speed dual-clutch (SSG)', gears: 7, drivetrain: 'RWD', weight_kg: 1332, weight_type: 'dry (lightest)', wiki: 'McLaren 720S'
  },
  '2020_mclaren_600lt_spider_by_mso.glb': {
    variant: '600LT Spider (McLaren Special Operations)', status: 'Limited production', basis: 'official',
    powertrain: 'ICE', engine: '3.8 L twin-turbocharged V8 (M838TE)', displacement_cc: 3799, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 600, power_rpm: 7500, torque_nm: 620, torque_rpm: '5,500', zero_100: 2.9, top_kmh: 324, top_note: 'roof up',
    transmission: '7-speed dual-clutch (SSG)', gears: 7, drivetrain: 'RWD', weight_kg: 1297, weight_type: 'dry (lightest)', wiki: 'McLaren 570S'
  },
  '2021_hongqi_s9.glb': {
    variant: 'S9', status: 'Limited production', basis: 'claimed',
    powertrain: 'Plug-in hybrid', engine: '4.0 L twin-turbocharged V8 + electric motors', displacement_cc: 4000, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol + electricity',
    power_ps: 1400, drivetrain: 'AWD', note: 'Output as announced by the manufacturer at launch.', wiki: 'Hongqi S9'
  },
  '2021_mercedes-benz_amg_gt_black_series.glb': {
    variant: 'Mercedes-AMG GT Black Series', status: 'Limited production', basis: 'official',
    powertrain: 'ICE', engine: '4.0 L twin-turbocharged flat-plane V8', displacement_cc: 3982, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 730, power_kw: 537, power_rpm: 6700, torque_nm: 800, torque_rpm: '2,000–6,000', zero_100: 3.2, top_kmh: 325,
    transmission: '7-speed dual-clutch', gears: 7, drivetrain: 'RWD', wiki: 'Mercedes-AMG GT'
  },
  '2024_alfa_romeo_33_stradale_ice.glb': {
    variant: '33 Stradale (petrol version)', status: 'Limited production — 33 units', basis: 'official',
    powertrain: 'ICE', engine: '3.0 L twin-turbocharged V6', displacement_cc: 2992, cylinders: 'V6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 620, power_q: '>', zero_100: 3.0, zero_100_q: '<', top_kmh: 333, transmission: '8-speed dual-clutch', gears: 8, drivetrain: 'RWD',
    production: '33 units (petrol and electric combined)', note: 'An electric version (750 CV) was offered as an alternative.', wiki: 'Alfa Romeo 33 Stradale (2023)'
  },

  /* ===================================================== SPORTS & GT */
  '2005_bmw_m3_e46_gtr_-_nfs_most_wanted.glb': {
    variant: 'M3 GTR (E46) — Need for Speed: Most Wanted livery', status: 'Game car', basis: 'base-model',
    powertrain: 'ICE', engine: '4.0 L naturally aspirated V8 (P60B40)', displacement_cc: 3997, cylinders: 'V8', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    drivetrain: 'RWD', note: 'Video-game version of BMW\'s 2001 ALMS race car. The real M3 GTR\'s output varied with series rules, so no single power figure is listed.',
    wiki: 'BMW M3 GTR'
  },
  '2021_bmw_m4_coupe_competition (1).glb': {
    variant: 'M4 Competition Coupé (G82)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '3.0 L twin-turbocharged inline-6 (S58)', displacement_cc: 2993, cylinders: 'Inline-6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 510, power_kw: 375, power_rpm: 6250, torque_nm: 650, torque_rpm: '2,750–5,500', zero_100: 3.9, top_kmh: 250, top_note: 'limited; 290 km/h with M Driver\'s Package',
    transmission: '8-speed M Steptronic automatic', gears: 8, drivetrain: 'RWD', weight_kg: 1725, weight_type: 'kerb (DIN)',
    length_mm: 4794, width_mm: 1887, height_mm: 1393, wheelbase_mm: 2857, wiki: 'BMW M4'
  },
  'bmw_m4csl.glb': {
    variant: 'M4 CSL (G82)', status: 'Limited production — 1,000 units', basis: 'official',
    powertrain: 'ICE', engine: '3.0 L twin-turbocharged inline-6 (S58)', displacement_cc: 2993, cylinders: 'Inline-6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 550, power_kw: 405, torque_nm: 650, zero_100: 3.7, top_kmh: 307, top_note: 'electronically limited',
    transmission: '8-speed M Steptronic automatic', gears: 8, drivetrain: 'RWD', weight_kg: 1625, weight_type: 'kerb (DIN)', production: '1,000 units', wiki: 'BMW M4'
  },
  '2022_bmw_m4_gt3.glb': {
    variant: 'M4 GT3', status: 'Race car', basis: 'race', series: 'FIA GT3 (IMSA, GT World Challenge, DTM, Nürburgring)',
    powertrain: 'ICE', engine: '3.0 L twin-turbocharged inline-6 (P58)', cylinders: 'Inline-6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_hp: 590, power_q: '≤', power_note: 'Up to 590 hp; actual output is set by each series\' Balance of Performance',
    transmission: '6-speed sequential', gears: 6, drivetrain: 'RWD', wiki: 'BMW M4 GT3'
  },
  '2025_bmw_m4_gt3_evo_g82.glb': {
    variant: 'M4 GT3 EVO', status: 'Race car', basis: 'race', series: 'FIA GT3',
    powertrain: 'ICE', engine: '3.0 L twin-turbocharged inline-6 (P58)', cylinders: 'Inline-6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_note: 'Output is set by each series\' Balance of Performance', transmission: '6-speed sequential', gears: 6, drivetrain: 'RWD', wiki: 'BMW M4 GT3'
  },
  '2022_porsche_911_gt3_992.glb': {
    variant: '911 GT3 (992)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '4.0 L naturally aspirated flat-6', displacement_cc: 3996, cylinders: 'Flat-6', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 510, power_kw: 375, power_rpm: 8400, torque_nm: 470, torque_rpm: '6,100', zero_100: 3.4, top_kmh: 318, top_note: 'PDK; 320 km/h with manual',
    transmission: '7-speed PDK dual-clutch (6-speed manual optional)', gears: 7, drivetrain: 'RWD', weight_kg: 1435, weight_type: 'kerb (DIN, PDK)',
    length_mm: 4573, width_mm: 1852, height_mm: 1279, wheelbase_mm: 2457, wiki: 'Porsche 911 GT3'
  },
  '2022_porsche_911_gt3_touring_992 (1).glb': {
    variant: '911 GT3 with Touring Package (992)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '4.0 L naturally aspirated flat-6', displacement_cc: 3996, cylinders: 'Flat-6', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 510, power_kw: 375, power_rpm: 8400, torque_nm: 470, torque_rpm: '6,100', zero_100: 3.4, top_kmh: 320, top_note: 'manual; 318 km/h with PDK',
    transmission: '6-speed manual or 7-speed PDK', drivetrain: 'RWD', length_mm: 4573, width_mm: 1852, height_mm: 1279, wheelbase_mm: 2457, wiki: 'Porsche 911 GT3'
  },
  '2023_porsche_911_gt3_rs_2.7_carrera_tribute_992.glb': {
    variant: '911 GT3 RS (992) — Carrera RS 2.7 tribute livery', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '4.0 L naturally aspirated flat-6', displacement_cc: 3996, cylinders: 'Flat-6', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 525, power_kw: 386, power_rpm: 8500, torque_nm: 465, torque_rpm: '6,300', zero_100: 3.2, top_kmh: 296,
    transmission: '7-speed PDK dual-clutch', gears: 7, drivetrain: 'RWD', weight_kg: 1450, weight_type: 'kerb (DIN)',
    note: 'The livery recalls the 1973 911 Carrera RS 2.7; mechanically it is a standard GT3 RS.', wiki: 'Porsche 911 GT3'
  },
  'porsche_992_gt3_rs.glb': {
    variant: '911 GT3 RS (992)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '4.0 L naturally aspirated flat-6', displacement_cc: 3996, cylinders: 'Flat-6', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 525, power_kw: 386, power_rpm: 8500, torque_nm: 465, torque_rpm: '6,300', zero_100: 3.2, top_kmh: 296,
    transmission: '7-speed PDK dual-clutch', gears: 7, drivetrain: 'RWD', weight_kg: 1450, weight_type: 'kerb (DIN)', wiki: 'Porsche 911 GT3'
  },
  '2011_ktm_x-bow_r.glb': {
    variant: 'X-Bow R', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '2.0 L turbocharged inline-4 (Audi TFSI)', displacement_cc: 1984, cylinders: 'Inline-4', aspiration: 'Turbocharged', fuel: 'Petrol',
    power_ps: 300, torque_nm: 400, zero_100: 3.9, transmission: '6-speed manual', gears: 6, drivetrain: 'RWD', weight_kg: 790, weight_type: 'dry', wiki: 'KTM X-Bow'
  },
  '2022_ktm_x-bow_gt-xr.glb': {
    variant: 'X-Bow GT-XR', status: 'Limited production', basis: 'official',
    powertrain: 'ICE', engine: '2.5 L turbocharged inline-5 (Audi)', displacement_cc: 2480, cylinders: 'Inline-5', aspiration: 'Turbocharged', fuel: 'Petrol',
    power_ps: 500, torque_nm: 581, zero_100: 3.4, top_kmh: 280, transmission: '7-speed dual-clutch', gears: 7, drivetrain: 'RWD', wiki: 'KTM X-Bow'
  },
  '2016_jaguar_f-type_project_7.glb': {
    variant: 'F-Type Project 7', status: 'Limited production — 250 units', basis: 'official',
    powertrain: 'ICE', engine: '5.0 L supercharged V8', displacement_cc: 5000, cylinders: 'V8', aspiration: 'Supercharged', fuel: 'Petrol',
    power_ps: 575, torque_nm: 680, zero_100: 3.9, top_kmh: 300, top_note: 'electronically limited',
    transmission: '8-speed automatic', gears: 8, drivetrain: 'RWD', production: '250 units', wiki: 'Jaguar F-Type'
  },
  '2020_infiniti_q60_project_black_s_se_-_asphalt_8.glb': {
    variant: 'Q60 Project Black S — Asphalt 8 special edition', status: 'Prototype / game car', basis: 'concept',
    powertrain: 'Hybrid', engine: '3.0 L twin-turbocharged V6 with Formula One-derived energy recovery', cylinders: 'V6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    drivetrain: 'RWD', note: 'Infiniti/Renault F1 prototype shown as a concept; this is its video-game version. No production figures exist.', wiki: 'Infiniti Q60'
  },
  '2021_alfa_romeo_giulia_gtam.glb': {
    variant: 'Giulia GTAm', status: 'Limited production — 500 GTA and GTAm combined', basis: 'official',
    powertrain: 'ICE', engine: '2.9 L twin-turbocharged V6', displacement_cc: 2891, cylinders: 'V6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 540, power_rpm: 6500, torque_nm: 600, torque_rpm: '2,500', zero_100: 3.6,
    transmission: '8-speed automatic', gears: 8, drivetrain: 'RWD', production: '500 units (GTA and GTAm)', wiki: 'Alfa Romeo Giulia (952)'
  },
  '2021_alfa_romeo_giulia_gtam_centro_stile.glb': {
    variant: 'Giulia GTAm (Centro Stile specification)', status: 'Limited production — 500 GTA and GTAm combined', basis: 'official',
    powertrain: 'ICE', engine: '2.9 L twin-turbocharged V6', displacement_cc: 2891, cylinders: 'V6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 540, power_rpm: 6500, torque_nm: 600, torque_rpm: '2,500', zero_100: 3.6,
    transmission: '8-speed automatic', gears: 8, drivetrain: 'RWD', production: '500 units (GTA and GTAm)', wiki: 'Alfa Romeo Giulia (952)'
  },
  '2024_aston_martin_db12.glb': {
    variant: 'DB12 coupé', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '4.0 L twin-turbocharged V8', displacement_cc: 3982, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 680, power_kw: 500, power_rpm: 6000, torque_nm: 800, torque_rpm: '2,750–6,000', zero_100: 3.6, top_kmh: 325,
    transmission: '8-speed automatic (ZF)', gears: 8, drivetrain: 'RWD', weight_kg: 1685, weight_type: 'dry', wiki: 'Aston Martin DB12'
  },
  '2023_mercedes-benz_a45_s_amg_4matic.glb': {
    variant: 'Mercedes-AMG A 45 S 4MATIC+', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '2.0 L turbocharged inline-4 (M139)', displacement_cc: 1991, cylinders: 'Inline-4', aspiration: 'Turbocharged', fuel: 'Petrol',
    power_ps: 421, power_kw: 310, power_rpm: 6750, torque_nm: 500, torque_rpm: '5,000–5,250', zero_100: 3.9, top_kmh: 270,
    transmission: '8-speed dual-clutch', gears: 8, drivetrain: 'AWD', wiki: 'Mercedes-Benz A-Class'
  },
  'bmw_m4_g82_coupe__free__high-detail.glb': {
    variant: 'M4 Coupé (G82) — exact version not identified', status: 'Production', basis: 'unidentified',
    powertrain: 'ICE', engine: '3.0 L twin-turbocharged inline-6 (S58)', displacement_cc: 2993, cylinders: 'Inline-6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    note: 'The model does not say whether it is the M4 (480 PS) or the M4 Competition (510 PS), so no single figure is shown.', wiki: 'BMW M4'
  },
  'mercedes-benz_slk55_special_edition_-_asphalt_8.glb': {
    variant: 'SLK 55 AMG — Asphalt 8 special edition', status: 'Game car', basis: 'unidentified',
    powertrain: 'ICE', cylinders: 'V8', aspiration: 'Naturally aspirated', fuel: 'Petrol', drivetrain: 'RWD',
    note: 'Video-game version. The SLK 55 AMG used a 5.4 L V8 (R171, 360 PS) and later a 5.5 L V8 (R172, 421 PS); the generation is not stated, so no figures are shown.',
    wiki: 'Mercedes-Benz SLK-Class'
  },
  'skyline_gt-r_v-spec_ii_special_edition_asphalt_8.glb': {
    variant: 'Skyline GT-R V-Spec II (R34) — Asphalt 8 special edition', status: 'Game car', basis: 'base-model',
    powertrain: 'ICE', engine: '2.6 L twin-turbocharged inline-6 (RB26DETT)', displacement_cc: 2568, cylinders: 'Inline-6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 280, power_rpm: 6800, torque_nm: 392, torque_rpm: '4,400', transmission: '6-speed manual (Getrag)', gears: 6, drivetrain: 'AWD',
    note: 'Video-game version. Figures are Nissan\'s for the production R34 GT-R V-Spec II.', wiki: 'Nissan Skyline GT-R'
  },

  /* ===================================================== RACE CARS */
  '1998_nissan_r390_gt1_long_tail.glb': {
    variant: 'R390 GT1 (1998 long-tail)', status: 'Race car', basis: 'race', series: '24 Hours of Le Mans, GT1 class',
    powertrain: 'ICE', engine: '3.5 L twin-turbocharged V8 (VRH35L)', displacement_cc: 3495, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    drivetrain: 'RWD', note: 'Finished third overall at Le Mans in 1998. Race output was restricted by intake regulations.', wiki: 'Nissan R390 GT1'
  },
  '1998_porsche_911_gt1.glb': {
    variant: '911 GT1-98', status: 'Race car', basis: 'race', series: '24 Hours of Le Mans / FIA GT, GT1 class',
    powertrain: 'ICE', engine: '3.2 L twin-turbocharged flat-6', displacement_cc: 3200, cylinders: 'Flat-6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    transmission: '6-speed sequential', gears: 6, drivetrain: 'RWD', note: 'Won the 1998 24 Hours of Le Mans. Output was restricted by intake regulations.', wiki: 'Porsche 911 GT1'
  },
  '2012_noble_m600_gt3.glb': {
    variant: 'M600 GT3', status: 'Race car', basis: 'race', series: 'FIA GT3',
    powertrain: 'ICE', engine: '4.4 L twin-turbocharged V8 (Volvo/Yamaha B8444S based)', displacement_cc: 4439, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    drivetrain: 'RWD', note: 'Race output is set by Balance of Performance; no figure was published for this car.', wiki: 'Noble M600'
  },
  '2015_porsche_919_hybrid_lmp1-h.glb': {
    variant: '919 Hybrid (2015)', status: 'Race car', basis: 'race', series: 'FIA WEC, LMP1-H — won Le Mans 2015',
    powertrain: 'Hybrid', engine: '2.0 L turbocharged V4 + front-axle electric motor (MGU)', displacement_cc: 2000, cylinders: 'V4', aspiration: 'Turbocharged', fuel: 'Petrol',
    motors: 'One front-axle electric motor; energy recovered from braking and exhaust', transmission: '7-speed sequential', gears: 7, drivetrain: 'AWD (hybrid boost)',
    weight_kg: 870, weight_type: 'minimum (regulations)', note: 'Porsche gave the combined output as around 900 PS (about 500 PS from the V4 plus over 400 PS electric).', wiki: 'Porsche 919 Hybrid'
  },
  '2017_porsche_919_hybrid_lmp1.glb': {
    variant: '919 Hybrid (2017)', status: 'Race car', basis: 'race', series: 'FIA WEC, LMP1-H — won Le Mans 2017',
    powertrain: 'Hybrid', engine: '2.0 L turbocharged V4 + front-axle electric motor (MGU)', displacement_cc: 2000, cylinders: 'V4', aspiration: 'Turbocharged', fuel: 'Petrol',
    transmission: '7-speed sequential', gears: 7, drivetrain: 'AWD (hybrid boost)', weight_kg: 875, weight_type: 'minimum (regulations)',
    note: 'Combined output of around 900 PS according to Porsche. The unrestricted 919 Evo (2018) reached 1,160 PS.', wiki: 'Porsche 919 Hybrid'
  },
  '2017_mercedes-benz_c_63_amg_dtm.glb': {
    variant: 'Mercedes-AMG C 63 DTM', status: 'Race car', basis: 'race', series: 'DTM (Deutsche Tourenwagen Masters)',
    powertrain: 'ICE', engine: '4.0 L naturally aspirated V8 (DTM specification)', displacement_cc: 4000, cylinders: 'V8', aspiration: 'Naturally aspirated (air restrictors)', fuel: 'Petrol',
    transmission: '6-speed sequential', gears: 6, drivetrain: 'RWD', note: 'Engine output is limited by DTM air restrictors.', wiki: 'Mercedes-AMG C-Coupé DTM'
  },
  '2018_ktm_x-bow_gt4.glb': {
    variant: 'X-Bow GT4', status: 'Race car', basis: 'race', series: 'SRO GT4',
    powertrain: 'ICE', engine: '2.0 L turbocharged inline-4 (Audi)', displacement_cc: 1984, cylinders: 'Inline-4', aspiration: 'Turbocharged', fuel: 'Petrol',
    drivetrain: 'RWD', note: 'Output is set by GT4 Balance of Performance.', wiki: 'KTM X-Bow'
  },
  '2018_mercedes-amg_gt4.glb': {
    variant: 'Mercedes-AMG GT4', status: 'Race car', basis: 'race', series: 'SRO GT4',
    powertrain: 'ICE', engine: '4.0 L twin-turbocharged V8', displacement_cc: 3982, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    drivetrain: 'RWD', note: 'Output is set by GT4 Balance of Performance.', wiki: 'Mercedes-AMG GT'
  },
  '2019_volkswagen_id._r.glb': {
    variant: 'ID. R', status: 'Race car (one-off record car)', basis: 'race', series: 'Pikes Peak record 2018 (7:57.148); Nürburgring EV record 2019',
    powertrain: 'Electric', motors: 'Two electric motors (one per axle)', fuel: 'Electricity',
    power_kw: 500, power_ps: 680, torque_nm: 650, zero_100: 2.25, drivetrain: 'AWD', weight_kg: 1100, weight_type: 'including driver, under', wiki: 'Volkswagen ID.R'
  },
  '2020_ktm_x-bow_gtx.glb': {
    variant: 'X-Bow GTX', status: 'Race car', basis: 'race', series: 'GT2 / SRO GT2 European Series',
    powertrain: 'ICE', engine: '2.5 L turbocharged inline-5 (Audi)', displacement_cc: 2480, cylinders: 'Inline-5', aspiration: 'Turbocharged', fuel: 'Petrol',
    drivetrain: 'RWD', note: 'Output is set by series Balance of Performance.', wiki: 'KTM X-Bow'
  },
  '2020_mercedes-benz_amg_gt3.glb': {
    variant: 'Mercedes-AMG GT3 (Evo)', status: 'Race car', basis: 'race', series: 'FIA GT3',
    powertrain: 'ICE', engine: '6.2 L naturally aspirated V8 (M159)', displacement_cc: 6208, cylinders: 'V8', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    transmission: '6-speed sequential', gears: 6, drivetrain: 'RWD', note: 'Output is set by each series\' Balance of Performance.', wiki: 'Mercedes-AMG GT3'
  },
  '2021_bentley_continental_gt3_pikes_peak.glb': {
    variant: 'Continental GT3 Pikes Peak', status: 'Race car', basis: 'race', series: 'Pikes Peak International Hill Climb',
    powertrain: 'ICE', engine: '4.0 L twin-turbocharged V8', displacement_cc: 3996, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Renewable fuel',
    drivetrain: 'RWD', note: 'Hill-climb variant of the Continental GT3; output not officially published.', wiki: 'Bentley Continental GT3'
  },
  '2021_lotus_emira_gt4_concept.glb': {
    variant: 'Emira GT4', status: 'Race car', basis: 'race', series: 'SRO GT4',
    powertrain: 'ICE', engine: '3.5 L supercharged V6 (Toyota 2GR)', displacement_cc: 3456, cylinders: 'V6', aspiration: 'Supercharged', fuel: 'Petrol',
    drivetrain: 'RWD', note: 'Output is set by GT4 Balance of Performance.', wiki: 'Lotus Emira'
  },
  '2022_peugeot_9x8_hybrid_hypercar_lmdh.glb': {
    variant: '9X8 (2022 launch specification, no rear wing)', status: 'Race car', basis: 'race', series: 'FIA WEC, Hypercar class',
    powertrain: 'Hybrid', engine: '2.6 L twin-turbocharged V6 + front-axle electric motor', displacement_cc: 2600, cylinders: 'V6', aspiration: 'Twin-turbocharged', fuel: 'Renewable fuel',
    power_kw: 500, power_note: 'Combined output capped by the Hypercar regulations (520 kW available from the V6, 200 kW from the motor)',
    transmission: '7-speed sequential', gears: 7, drivetrain: 'AWD (hybrid, above 190 km/h)', weight_kg: 1030, weight_type: 'minimum (regulations)',
    note: 'Built to Le Mans Hypercar (LMH) rules — the file name says LMDh, but the 9X8 is an LMH car.', wiki: 'Peugeot 9X8'
  },
  '2024_peugeot_9x8_hybrid_hypercar_lmh.glb': {
    variant: '9X8 (2024 evolution, with rear wing)', status: 'Race car', basis: 'race', series: 'FIA WEC, Hypercar class',
    powertrain: 'Hybrid', engine: '2.6 L twin-turbocharged V6 + front-axle electric motor', displacement_cc: 2600, cylinders: 'V6', aspiration: 'Twin-turbocharged', fuel: 'Renewable fuel',
    power_kw: 500, power_note: 'Combined output capped by the Hypercar regulations', transmission: '7-speed sequential', gears: 7, drivetrain: 'AWD (hybrid)',
    weight_kg: 1030, weight_type: 'minimum (regulations)', wiki: 'Peugeot 9X8'
  },
  '2023_hammerhead_-_horizon_motorsport_trans-am.glb': {
    variant: 'Hammerhead Trans-Am racer', status: 'Race car', basis: 'race', series: 'Trans-Am Series',
    note: 'No manufacturer specification has been published for this car.'
  },
  'lamborghini_huracan_gt3.glb': {
    variant: 'Huracán GT3', status: 'Race car', basis: 'race', series: 'FIA GT3',
    powertrain: 'ICE', engine: '5.2 L naturally aspirated V10', displacement_cc: 5204, cylinders: 'V10', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    transmission: '6-speed sequential (Xtrac)', gears: 6, drivetrain: 'RWD', note: 'Output is set by each series\' Balance of Performance.', wiki: 'Lamborghini Huracán GT3'
  },
  'mclaren_mp45_formula_one.glb': {
    variant: 'MP4/5 (1989)', status: 'Race car', basis: 'race', series: 'Formula One 1989 — Constructors\' and Drivers\' champion',
    powertrain: 'ICE', engine: '3.5 L naturally aspirated Honda RA109E V10', displacement_cc: 3490, cylinders: 'V10', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    transmission: '6-speed manual', gears: 6, drivetrain: 'RWD', weight_kg: 500, weight_type: 'minimum (regulations)',
    note: 'Honda did not publish an official output figure.', wiki: 'McLaren MP4/5'
  },
  'mercedes-amg_gt3_red_bull_racing.glb': {
    variant: 'Mercedes-AMG GT3 (Red Bull livery)', status: 'Race car', basis: 'race', series: 'FIA GT3',
    powertrain: 'ICE', engine: '6.2 L naturally aspirated V8 (M159)', displacement_cc: 6208, cylinders: 'V8', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    transmission: '6-speed sequential', gears: 6, drivetrain: 'RWD', note: 'Output is set by each series\' Balance of Performance.', wiki: 'Mercedes-AMG GT3'
  },
  'mercedes-amg_w14_formula_one_2023.glb': {
    variant: 'W14 E Performance (2023)', status: 'Race car', basis: 'race', series: 'Formula One 2023',
    powertrain: 'Hybrid', engine: '1.6 L turbocharged V6 hybrid (M14 E Performance)', displacement_cc: 1600, cylinders: 'V6', aspiration: 'Turbocharged (MGU-H)', fuel: 'Petrol (E10)',
    transmission: '8-speed seamless sequential', gears: 8, drivetrain: 'RWD', weight_kg: 798, weight_type: 'minimum incl. driver (regulations)',
    note: 'Formula One teams do not publish power figures.', wiki: 'Mercedes W14'
  },
  '2026_red_bull_racing_rb22.glb': {
    variant: 'RB22 (2026)', status: 'Race car', basis: 'race', series: 'Formula One 2026',
    powertrain: 'Hybrid', engine: '1.6 L turbocharged V6 hybrid (Red Bull Ford Powertrains)', displacement_cc: 1600, cylinders: 'V6', aspiration: 'Turbocharged', fuel: 'Sustainable fuel',
    transmission: '8-speed seamless sequential', gears: 8, drivetrain: 'RWD',
    note: 'Built to the 2026 Formula One regulations (no MGU-H, a larger electric share). Teams do not publish power figures.', wiki: '2026 Formula One World Championship'
  },

  /* ===================================================== MUSCLE */
  '1968_dodge_charger_mid_engine_hellacious_f9.glb': {
    variant: 'Charger "Hellacious" mid-engine (F9 film car)', status: 'Film car — custom build', basis: 'fictional',
    note: 'A custom mid-engined Charger built for F9 (2021). It has no factory counterpart and no official specifications.'
  },
  '1970_dodge_charger_rt_fast__furious (1).glb': {
    variant: 'Charger R/T (1970) — The Fast and the Furious film car', status: 'Film car', basis: 'base-model',
    powertrain: 'ICE', engine: '7.2 L 440 Magnum V8', displacement_cc: 7206, cylinders: 'V8', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 375, power_rpm: 4600, power_note: 'SAE gross rating, as quoted in 1970', torque_lbft: 480, torque_rpm: '3,200',
    transmission: '3-speed TorqueFlite automatic or 4-speed manual', drivetrain: 'RWD',
    note: 'Figures are Dodge\'s for the production 1970 Charger R/T 440. The film car\'s supercharger was a prop.', wiki: 'Dodge Charger (1966)'
  },
  'dodge_charger_fast__furious_8.glb': {
    variant: 'Charger (The Fate of the Furious film car)', status: 'Film car — custom build', basis: 'fictional',
    note: 'Custom-built film car with no factory counterpart; no official specifications exist.'
  },
  '2015_dodge_challenger_392_hemi_scat_pack_shaker.glb': {
    variant: 'Challenger R/T Scat Pack Shaker (2015)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '6.4 L (392) Hemi V8', displacement_cc: 6417, cylinders: 'V8', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 485, power_rpm: 6100, torque_lbft: 475, torque_rpm: '4,100', transmission: '6-speed manual or 8-speed automatic', drivetrain: 'RWD', wiki: 'Dodge Challenger'
  },
  '2015_dodge_challenger_rt_shaker_f7.glb': {
    variant: 'Challenger R/T Shaker (2015) — Furious 7 film car', status: 'Film car', basis: 'base-model',
    powertrain: 'ICE', engine: '5.7 L Hemi V8', displacement_cc: 5654, cylinders: 'V8', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 375, power_note: 'Manual; 372 hp with the automatic', torque_lbft: 410,
    transmission: '6-speed manual or 8-speed automatic', drivetrain: 'RWD', note: 'Figures are Dodge\'s for the production 2015 Challenger R/T Shaker.', wiki: 'Dodge Challenger'
  },
  '2013_ford_mustang_gt_need_for_speed_movie.glb': {
    variant: 'Mustang (Need for Speed film car)', status: 'Film car — custom widebody', basis: 'base-model',
    powertrain: 'ICE', engine: '5.0 L "Coyote" V8', displacement_cc: 4951, cylinders: 'V8', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 420, power_rpm: 6500, torque_lbft: 390, torque_rpm: '4,250', transmission: '6-speed manual or 6-speed automatic', drivetrain: 'RWD',
    note: 'Figures are Ford\'s for the production 2013 Mustang GT. The film cars were custom widebody builds.', wiki: 'Ford Mustang (fifth generation)'
  },
  '2019_ford_mustang_rtr_spec5_10th_anniversary.glb': {
    variant: 'Mustang RTR Spec 5 10th Anniversary', status: 'Modified (RTR Vehicles)', basis: 'base-model',
    powertrain: 'ICE', engine: '5.0 L "Coyote" V8', displacement_cc: 5038, cylinders: 'V8', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 460, power_rpm: 7000, torque_lbft: 420, torque_rpm: '4,600', transmission: '6-speed manual or 10-speed automatic', drivetrain: 'RWD',
    note: 'Figures are Ford\'s for the 2019 Mustang GT the conversion starts from; RTR\'s supercharged Spec 5 output is not shown.', wiki: 'Ford Mustang (sixth generation)'
  },
  '2020_ford_mustang_shelby_gt500.glb': {
    variant: 'Shelby GT500 (2020)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '5.2 L supercharged V8 ("Predator")', displacement_cc: 5163, cylinders: 'V8', aspiration: 'Supercharged', fuel: 'Petrol',
    power_hp: 760, power_rpm: 7300, torque_lbft: 625, torque_rpm: '5,000', top_kmh: 290, top_note: 'electronically limited',
    transmission: '7-speed dual-clutch (Tremec)', gears: 7, drivetrain: 'RWD', wiki: 'Shelby Mustang'
  },
  '2024_ford_shelby_super_snake_s650.glb': {
    variant: 'Shelby Super Snake (S650)', status: 'Limited production (Shelby American)', basis: 'official',
    powertrain: 'ICE', engine: '5.0 L supercharged V8', displacement_cc: 5038, cylinders: 'V8', aspiration: 'Supercharged', fuel: 'Petrol',
    power_hp: 830, power_q: '≥', power_note: 'Shelby American figure for the S650 Super Snake', drivetrain: 'RWD', wiki: 'Shelby Mustang'
  },
  '2015_ford_mustang_rtr_spec_5_concept.glb': {
    variant: 'Mustang RTR Spec 5 concept', status: 'Concept (RTR Vehicles)', basis: 'base-model',
    powertrain: 'ICE', engine: '5.0 L "Coyote" V8', displacement_cc: 4951, cylinders: 'V8', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 435, power_rpm: 6500, torque_lbft: 400, torque_rpm: '4,250', drivetrain: 'RWD',
    note: 'Figures are Ford\'s for the 2015 Mustang GT the concept was built on.', wiki: 'Ford Mustang (sixth generation)'
  },
  '2018_dodge_challenger_srt_demon.glb': {
    variant: 'Challenger SRT Demon (2018)', status: 'Limited production', basis: 'official',
    powertrain: 'ICE', engine: '6.2 L supercharged Hemi V8', displacement_cc: 6166, cylinders: 'V8', aspiration: 'Supercharged', fuel: 'Petrol (100+ octane for full output)',
    power_hp: 840, power_rpm: 6300, power_note: 'On 100+ octane race fuel; 808 hp on 91-octane pump fuel', torque_lbft: 770, torque_rpm: '4,200',
    zero_60: 2.3, transmission: '8-speed automatic (TorqueFlite)', gears: 8, drivetrain: 'RWD', wiki: 'Dodge Challenger SRT Demon'
  },

  /* ===================================================== TUNERS */
  '1999_nissan_skyline_gtr_r34_c-west__2f2f.glb': {
    variant: 'Skyline GT-R (R34) with C-West body kit — 2 Fast 2 Furious film car', status: 'Film car / modified', basis: 'base-model',
    powertrain: 'ICE', engine: '2.6 L twin-turbocharged inline-6 (RB26DETT)', displacement_cc: 2568, cylinders: 'Inline-6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 280, power_rpm: 6800, torque_nm: 392, torque_rpm: '4,400', transmission: '6-speed manual (Getrag)', gears: 6, drivetrain: 'AWD',
    note: 'Figures are Nissan\'s for the production R34 GT-R.', wiki: 'Nissan Skyline GT-R'
  },
  '2013_rocket_bunny_v2_-_nissan_s13_240sx__180sx.glb': {
    variant: '240SX / 180SX (S13) with Rocket Bunny V2 kit', status: 'Modified', basis: 'unidentified',
    powertrain: 'ICE', drivetrain: 'RWD', fuel: 'Petrol',
    note: 'Depending on market and year the S13 used the 2.4 L KA24 (240SX) or the turbocharged 1.8/2.0 L CA18DET/SR20DET (180SX). The engine of this build is not stated.',
    wiki: 'Nissan 240SX'
  },
  '2017_porsche_gt-rsr_991_duke_dynamics_widebody (1).glb': {
    variant: '911 (991) with Duke Dynamics GT-RSR widebody', status: 'Modified', basis: 'unidentified',
    powertrain: 'ICE', cylinders: 'Flat-6', fuel: 'Petrol',
    note: 'Aftermarket body kit for the 991-generation 911. The donor model is not stated, so no figures are shown.', wiki: 'Porsche 911 (991)'
  },
  '2018_aimgain_gt_acura_nsx_nc1_aero_kit.glb': {
    variant: 'NSX (NC1) with AIMGAIN GT aero kit', status: 'Modified', basis: 'base-model',
    powertrain: 'Hybrid', engine: '3.5 L twin-turbocharged V6 + three electric motors', displacement_cc: 3493, cylinders: 'V6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_hp: 573, torque_lbft: 476, transmission: '9-speed dual-clutch', gears: 9, drivetrain: 'AWD',
    note: 'Figures are Acura\'s for the production NSX (NC1). The aero kit is cosmetic/aerodynamic.', wiki: 'Honda NSX (second generation)'
  },
  '2019_lamborghini_huracan_gt_lbsilhouette.glb': {
    variant: 'Huracán with Liberty Walk LB-Silhouette Works GT kit', status: 'Modified', basis: 'base-model',
    powertrain: 'ICE', engine: '5.2 L naturally aspirated V10', displacement_cc: 5204, cylinders: 'V10', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 610, torque_nm: 560, transmission: '7-speed dual-clutch', gears: 7, drivetrain: 'AWD',
    note: 'Figures are Lamborghini\'s for the Huracán LP 610-4 the kit is designed for.', wiki: 'Lamborghini Huracán'
  },
  '2022_bmw_g82_m4_adro_carbon_fiber_widebody_kit (1).glb': {
    variant: 'M4 (G82) with ADRO carbon widebody kit', status: 'Modified', basis: 'unidentified',
    powertrain: 'ICE', engine: '3.0 L twin-turbocharged inline-6 (S58)', displacement_cc: 2993, cylinders: 'Inline-6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    note: 'Whether the donor car is an M4 (480 PS) or M4 Competition (510 PS) is not stated.', wiki: 'BMW M4'
  },
  'bmw_m4_modified_widebody.glb': {
    variant: 'M4 with widebody modifications', status: 'Modified', basis: 'unidentified',
    powertrain: 'ICE', fuel: 'Petrol', note: 'Custom build; the donor generation and engine are not stated.', wiki: 'BMW M4'
  },
  'bugatti_chiron_mansory.glb': {
    variant: 'Chiron with Mansory body (Centuria)', status: 'Modified (Mansory)', basis: 'base-model',
    powertrain: 'ICE', engine: '8.0 L quad-turbocharged W16', displacement_cc: 7993, cylinders: 'W16', aspiration: 'Quad-turbocharged', fuel: 'Petrol',
    power_ps: 1500, power_kw: 1103, power_rpm: 6700, torque_nm: 1600, torque_rpm: '2,000–6,000', zero_100: 2.5, zero_100_q: '<', top_kmh: 420, top_note: 'electronically limited',
    transmission: '7-speed dual-clutch', gears: 7, drivetrain: 'AWD',
    note: 'Figures are Bugatti\'s for the standard Chiron. Mansory\'s claimed output for its conversion is not shown.', wiki: 'Bugatti Chiron'
  },
  '2003_mitsubishi_eclipse_spyder_gts_shine_street.glb': {
    variant: 'Eclipse Spyder GTS (2003) — "Shine Street" modified', status: 'Modified', basis: 'base-model',
    powertrain: 'ICE', engine: '3.0 L V6 (6G72)', displacement_cc: 2972, cylinders: 'V6', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 210, transmission: '5-speed manual or 4-speed automatic', drivetrain: 'FWD',
    note: 'Figures are Mitsubishi\'s for the production 2003 Eclipse Spyder GTS.', wiki: 'Mitsubishi Eclipse'
  },
  '2014_fifteen52_ford_focus_st_trackster.glb': {
    variant: 'Focus ST "Trackster" by fifteen52', status: 'Modified (SEMA build)', basis: 'base-model',
    powertrain: 'ICE', engine: '2.0 L turbocharged EcoBoost inline-4', displacement_cc: 1999, cylinders: 'Inline-4', aspiration: 'Turbocharged', fuel: 'Petrol',
    power_hp: 252, transmission: '6-speed manual', gears: 6, drivetrain: 'FWD',
    note: 'Figures are Ford\'s for the production Focus ST (US rating).', wiki: 'Ford Focus ST'
  },
  '2016_volkswagen_golf_gti_clubsport_-_pandem.glb': {
    variant: 'Golf GTI Clubsport (Mk7) with Pandem kit', status: 'Modified', basis: 'base-model',
    powertrain: 'ICE', engine: '2.0 L turbocharged inline-4 (EA888)', displacement_cc: 1984, cylinders: 'Inline-4', aspiration: 'Turbocharged', fuel: 'Petrol',
    power_ps: 265, power_note: '290 PS for up to 10 s with overboost', torque_nm: 350, zero_100: 5.9, top_kmh: 250,
    transmission: '6-speed manual or 6-speed DSG', gears: 6, drivetrain: 'FWD', note: 'Figures are Volkswagen\'s for the production Golf GTI Clubsport.', wiki: 'Volkswagen Golf GTI'
  },
  '2016_krc_japan_rx-7_zetsuei_cfi-02r.glb': {
    variant: 'RX-7 (FD3S) — KRC Japan "Zetsuei" CFI-02R build', status: 'Modified', basis: 'unidentified',
    powertrain: 'ICE', engine: '1.3 L twin-turbocharged twin-rotor Wankel (13B-REW)', displacement_cc: 1308, cylinders: 'Twin-rotor', aspiration: 'Sequential twin-turbocharged', fuel: 'Petrol',
    drivetrain: 'RWD', note: 'Factory FD3S output ranged from 255 to 280 PS by year; the donor year and tune of this build are not stated.', wiki: 'Mazda RX-7'
  },
  '2017_mansory_gronos_g500_black_desert_g63.glb': {
    variant: 'Mansory Gronos "Black Desert" (G 63 based)', status: 'Modified (Mansory)', basis: 'base-model',
    powertrain: 'ICE', engine: '5.5 L twin-turbocharged V8', displacement_cc: 5461, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 571, torque_nm: 760, transmission: '7-speed automatic', gears: 7, drivetrain: '4WD',
    note: 'Figures are Mercedes-AMG\'s for the W463 G 63 (2016–2018). Mansory\'s claimed output is not shown.', wiki: 'Mercedes-Benz G-Class'
  },
  '2021_chevrolet_corvette_c8_widebody_vouno.glb': {
    variant: 'Corvette Stingray (C8) with Vouno widebody', status: 'Modified', basis: 'unidentified',
    powertrain: 'ICE', engine: '6.2 L naturally aspirated V8 (LT2)', displacement_cc: 6162, cylinders: 'V8', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    transmission: '8-speed dual-clutch', gears: 8, drivetrain: 'RWD',
    note: 'The LT2 makes 490 hp, or 495 hp with the performance exhaust; which applies here is not stated.', wiki: 'Chevrolet Corvette (C8)'
  },
  '2021_lb_sihouette_gr_supra_csr2_wrap.glb': {
    variant: 'GR Supra (A90) with Liberty Walk LB-Silhouette kit — CSR2 wrap', status: 'Modified / game livery', basis: 'unidentified',
    powertrain: 'ICE', fuel: 'Petrol', drivetrain: 'RWD',
    note: 'The A90 Supra was sold with 2.0 L four-cylinder and 3.0 L six-cylinder engines whose outputs changed by year; the donor car is not stated.', wiki: 'Toyota Supra'
  },
  '2026_zacoe_bmw_g87_m2_widebody_carbon_fiber_kit.glb': {
    variant: 'M2 (G87) with Zacoe carbon widebody kit', status: 'Modified', basis: 'unidentified',
    powertrain: 'ICE', engine: '3.0 L twin-turbocharged inline-6 (S58)', displacement_cc: 2993, cylinders: 'Inline-6', aspiration: 'Twin-turbocharged', fuel: 'Petrol', drivetrain: 'RWD',
    note: 'The G87 M2 was rated at 460 PS at launch and 480 PS from the 2025 update; the donor car is not stated.', wiki: 'BMW M2'
  },
  'ferrari_f40_liberty_walk.glb': {
    variant: 'F40 with Liberty Walk body kit', status: 'Modified', basis: 'base-model',
    powertrain: 'ICE', engine: '2.9 L twin-turbocharged V8', displacement_cc: 2936, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 478, power_kw: 352, power_rpm: 7000, torque_nm: 577, torque_rpm: '4,000', top_kmh: 324,
    transmission: '5-speed manual', gears: 5, drivetrain: 'RWD', weight_kg: 1100, weight_type: 'dry',
    note: 'Figures are Ferrari\'s for the production F40.', wiki: 'Ferrari F40'
  },
  'lamborghini_aventador_svj_mansory_twin_turbo_pbr.glb': {
    variant: 'Aventador SVJ with Mansory body', status: 'Modified (Mansory)', basis: 'base-model',
    powertrain: 'ICE', engine: '6.5 L naturally aspirated V12', displacement_cc: 6498, cylinders: 'V12', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 770, power_rpm: 8500, torque_nm: 720, torque_rpm: '6,750', zero_100: 2.8, top_kmh: 350, top_q: '>',
    transmission: '7-speed ISR automated manual', gears: 7, drivetrain: 'AWD', weight_kg: 1525, weight_type: 'dry',
    note: 'Figures are Lamborghini\'s for the factory Aventador SVJ. The twin-turbo conversion in the model\'s name is not factory and its output is not shown.',
    wiki: 'Lamborghini Aventador'
  },

  /* ===================================================== CLASSICS */
  '1965_austin_mini_cooper_s.glb': {
    variant: 'Mini Cooper S (1965)', status: 'Production', basis: 'unidentified',
    powertrain: 'ICE', engine: 'BMC A-series inline-4', cylinders: 'Inline-4', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    transmission: '4-speed manual', gears: 4, drivetrain: 'FWD',
    note: 'In 1965 the Cooper S was offered with 970 cc and 1,275 cc engines; which one this car has is not stated.', wiki: 'Mini Cooper'
  },
  '1965_peel_trident.glb': {
    variant: 'Trident', status: 'Production (microcar)', basis: 'official',
    powertrain: 'ICE', engine: '49 cc DKW single-cylinder two-stroke', displacement_cc: 49, cylinders: 'Single', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 4.2, transmission: '3-speed manual (no reverse)', gears: 3, wiki: 'Peel Trident'
  },
  '1971_corvette_c3_stingray_t-top_350.glb': {
    variant: 'Corvette Stingray (C3) T-top, 350 V8 (1971)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '5.7 L (350 cu in) small-block V8 (base L48)', displacement_cc: 5733, cylinders: 'V8', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 270, power_rpm: 4800, power_note: 'SAE gross rating of the 1971 base engine', transmission: '4-speed manual or 3-speed automatic', drivetrain: 'RWD',
    wiki: 'Chevrolet Corvette (C3)'
  },
  '1982_porsche_930_911_turbo_3.3.glb': {
    variant: '911 Turbo 3.3 (930)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '3.3 L turbocharged flat-6 (intercooled)', displacement_cc: 3299, cylinders: 'Flat-6', aspiration: 'Turbocharged', fuel: 'Petrol',
    power_ps: 300, power_kw: 221, power_rpm: 5500, power_note: 'European specification', torque_nm: 412, torque_rpm: '4,000', zero_100: 5.4, top_kmh: 260,
    transmission: '4-speed manual', gears: 4, drivetrain: 'RWD', wiki: 'Porsche 930'
  },
  '1985_delorean_dmc-12_time_machine_bttf.glb': {
    variant: 'DMC-12 "Time Machine" (Back to the Future film car)', status: 'Film car', basis: 'base-model',
    powertrain: 'ICE', engine: '2.85 L PRV V6', displacement_cc: 2849, cylinders: 'V6', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 130, power_note: 'US specification', transmission: '5-speed manual or 3-speed automatic', drivetrain: 'RWD',
    note: 'Figures are DeLorean\'s for the production DMC-12; the film props added nothing mechanical.', wiki: 'DeLorean DMC-12'
  },
  '1985_ferrari_288_gto.glb': {
    variant: '288 GTO', status: 'Limited production — 272 units', basis: 'official',
    powertrain: 'ICE', engine: '2.85 L twin-turbocharged V8', displacement_cc: 2855, cylinders: 'V8', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 400, power_rpm: 7000, torque_nm: 496, torque_rpm: '3,800', top_kmh: 305,
    transmission: '5-speed manual', gears: 5, drivetrain: 'RWD', weight_kg: 1160, weight_type: 'dry', production: '272 units', wiki: 'Ferrari 288 GTO'
  },

  /* ===================================================== LUXURY */
  '2010_bentley_continental_supersports.glb': {
    variant: 'Continental Supersports (2010)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '6.0 L twin-turbocharged W12 (flex-fuel)', displacement_cc: 5998, cylinders: 'W12', aspiration: 'Twin-turbocharged', fuel: 'Petrol / E85',
    power_ps: 630, power_rpm: 6000, torque_nm: 800, torque_rpm: '1,700–5,600', zero_100: 3.9, top_kmh: 329,
    transmission: '6-speed automatic (Quickshift)', gears: 6, drivetrain: 'AWD', wiki: 'Bentley Continental GT'
  },
  '2016_rolls-royce_dawn.glb': {
    variant: 'Dawn', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '6.6 L twin-turbocharged V12', displacement_cc: 6592, cylinders: 'V12', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_ps: 570, power_hp: 563, power_rpm: 5250, torque_nm: 780, torque_rpm: '1,500', zero_100: 5.0, top_kmh: 250, top_note: 'electronically limited',
    transmission: '8-speed automatic (ZF)', gears: 8, drivetrain: 'RWD', weight_kg: 2560, weight_type: 'kerb',
    length_mm: 5285, width_mm: 1947, height_mm: 1502, wheelbase_mm: 3112, wiki: 'Rolls-Royce Dawn'
  },
  '2021_mercedes-benz_s-class_maybach.glb': {
    variant: 'Mercedes-Maybach S-Class (Z223)', status: 'Production', basis: 'unidentified',
    powertrain: 'ICE', fuel: 'Petrol', drivetrain: 'AWD',
    note: 'Sold as the S 580 4MATIC (4.0 L V8 with mild hybrid) and S 680 4MATIC (6.0 L V12). Which one this model depicts is not stated.',
    wiki: 'Mercedes-Benz S-Class (W223)'
  },

  /* ===================================================== COMPACTS */
  '2018_mini_john_cooper_works.glb': {
    variant: 'John Cooper Works 3-door (F56)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '2.0 L turbocharged inline-4', displacement_cc: 1998, cylinders: 'Inline-4', aspiration: 'Turbocharged', fuel: 'Petrol',
    power_ps: 231, power_kw: 170, torque_nm: 320, zero_100: 6.3, top_kmh: 246, transmission: '6-speed manual or 8-speed Steptronic', drivetrain: 'FWD',
    wiki: 'Mini Hatch'
  },
  '2021_volkswagen_polo_comfortline_plus.glb': {
    variant: 'Polo Comfortline Plus (India market)', status: 'Production', basis: 'unidentified',
    powertrain: 'ICE', fuel: 'Petrol', drivetrain: 'FWD',
    note: 'Indian-market Polo trims used 1.0 L three-cylinder engines in naturally aspirated and turbocharged (TSI) forms; the engine of this trim is not stated in the model.',
    wiki: 'Volkswagen Polo'
  },

  /* ===================================================== TRUCKS & SUVs */
  '2013_mercedes-benz_g-class_g_550.glb': {
    variant: 'G 550 (W463, 2013, US market)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '5.5 L naturally aspirated V8', displacement_cc: 5461, cylinders: 'V8', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 382, power_rpm: 6000, torque_lbft: 391, transmission: '7-speed automatic', gears: 7, drivetrain: '4WD', wiki: 'Mercedes-Benz G-Class'
  },
  '2020_jeep_gladiator.glb': {
    variant: 'Gladiator (JT, 2020)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '3.6 L Pentastar V6', displacement_cc: 3604, cylinders: 'V6', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 285, power_rpm: 6400, torque_lbft: 260, torque_rpm: '4,800', transmission: '6-speed manual or 8-speed automatic', drivetrain: '4WD',
    note: 'The 3.6 L V6 was the only engine for the 2020 model year.', wiki: 'Jeep Gladiator (JT)'
  },
  '2021_ram_1500_trx.glb': {
    variant: '1500 TRX', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '6.2 L supercharged Hemi V8', displacement_cc: 6166, cylinders: 'V8', aspiration: 'Supercharged', fuel: 'Petrol',
    power_hp: 702, power_rpm: 6100, torque_lbft: 650, torque_rpm: '4,800', zero_60: 3.7, top_kmh: 190, top_note: 'electronically limited',
    transmission: '8-speed automatic', gears: 8, drivetrain: '4WD', wiki: 'Ram 1500 TRX'
  },
  '2024_ford_f-150_raptor_r.glb': {
    variant: 'F-150 Raptor R (2024)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '5.2 L supercharged V8', displacement_cc: 5163, cylinders: 'V8', aspiration: 'Supercharged', fuel: 'Petrol',
    power_hp: 720, torque_lbft: 640, transmission: '10-speed automatic', gears: 10, drivetrain: '4WD', wiki: 'Ford F-150 Raptor'
  },
  '2024_ford_f-150_raptor_r (1).glb': {
    variant: 'F-150 Raptor R (2024) — second colourway', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '5.2 L supercharged V8', displacement_cc: 5163, cylinders: 'V8', aspiration: 'Supercharged', fuel: 'Petrol',
    power_hp: 720, torque_lbft: 640, transmission: '10-speed automatic', gears: 10, drivetrain: '4WD', wiki: 'Ford F-150 Raptor'
  },
  '2024_gmc_sierra_1500_at4x.glb': {
    variant: 'Sierra 1500 AT4X (2024)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '6.2 L V8 (L87)', displacement_cc: 6162, cylinders: 'V8', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 420, torque_lbft: 460, transmission: '10-speed automatic', gears: 10, drivetrain: '4WD', wiki: 'GMC Sierra'
  },
  '2008_land_rover_range_rover_supercharged.glb': {
    variant: 'Range Rover Supercharged (L322, 4.2)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '4.2 L supercharged V8', displacement_cc: 4197, cylinders: 'V8', aspiration: 'Supercharged', fuel: 'Petrol',
    power_ps: 400, torque_nm: 560, transmission: '6-speed automatic (ZF)', gears: 6, drivetrain: '4WD', wiki: 'Range Rover (L322)'
  },
  '2010_ford_f-150_svt_raptor_r.glb': {
    variant: 'F-150 SVT Raptor R (off-road race truck)', status: 'Race truck', basis: 'race', series: 'Desert racing (Baja 1000)',
    powertrain: 'ICE', fuel: 'Petrol', drivetrain: '4WD',
    note: 'Ford\'s competition version of the first-generation SVT Raptor; its race output was not officially published.', wiki: 'Ford F-150 SVT Raptor'
  },
  '2014_ford_ranger_dakar.glb': {
    variant: 'Ranger Dakar rally raid truck', status: 'Race truck', basis: 'race', series: 'Dakar Rally',
    note: 'Purpose-built rally-raid vehicle; no official specification has been published for this car.'
  },
  '2015_chevrolet_silverado_high_country_2500hd.glb': {
    variant: 'Silverado 2500HD High Country (2015)', status: 'Production', basis: 'unidentified',
    powertrain: 'ICE', drivetrain: '4WD',
    note: 'Offered with a 6.0 L Vortec petrol V8 or a 6.6 L Duramax turbo-diesel V8; the engine of this truck is not stated.', wiki: 'Chevrolet Silverado'
  },
  '2016_nissan_titan_warrior_concept.glb': {
    variant: 'Titan Warrior concept', status: 'Concept', basis: 'concept',
    powertrain: 'ICE', engine: '5.0 L Cummins turbo-diesel V8', displacement_cc: 5000, cylinders: 'V8', aspiration: 'Turbocharged', fuel: 'Diesel', drivetrain: '4WD',
    note: 'Off-road concept based on the Titan XD; no separate performance figures were published.', wiki: 'Nissan Titan'
  },
  '2016_nissan_titan_xd_crew_cab_pro-4x.glb': {
    variant: 'Titan XD Crew Cab PRO-4X (2016)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '5.0 L Cummins turbo-diesel V8', displacement_cc: 5000, cylinders: 'V8', aspiration: 'Turbocharged', fuel: 'Diesel',
    power_hp: 310, power_rpm: 3200, torque_lbft: 555, torque_rpm: '1,600', transmission: '6-speed automatic (Aisin)', gears: 6, drivetrain: '4WD', wiki: 'Nissan Titan'
  },
  '2016_polaris_rzr_xp_1000_eps_high_lifter.glb': {
    variant: 'RZR XP 1000 EPS High Lifter Edition', status: 'Production (side-by-side UTV)', basis: 'official',
    powertrain: 'ICE', engine: '999 cc ProStar parallel twin', displacement_cc: 999, cylinders: 'Twin', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 110, transmission: 'CVT (PVT)', drivetrain: 'On-demand AWD', wiki: 'Polaris RZR'
  },
  '2017_equipped_chevrolet_colorado_z71_off_road.glb': {
    variant: 'Colorado Z71 (2017) with off-road accessories', status: 'Modified', basis: 'unidentified',
    powertrain: 'ICE', drivetrain: '4WD',
    note: 'The 2017 Colorado Z71 was offered with a 3.6 L V6 or a 2.8 L Duramax diesel; the engine is not stated.', wiki: 'Chevrolet Colorado'
  },
  '2019_chevrolet_silverado_trail_boss_z71.glb': {
    variant: 'Silverado 1500 LT Trail Boss (2019)', status: 'Production', basis: 'unidentified',
    powertrain: 'ICE', fuel: 'Petrol', drivetrain: '4WD',
    note: 'Offered with a 5.3 L V8 or 6.2 L V8; the engine of this truck is not stated.', wiki: 'Chevrolet Silverado'
  },
  '2019_jeep_cherokee.glb': {
    variant: 'Cherokee (KL, 2019)', status: 'Production', basis: 'unidentified',
    powertrain: 'ICE', fuel: 'Petrol',
    note: 'The 2019 Cherokee came with 2.4 L, 2.0 L turbo and 3.2 L V6 engines; the version is not stated.', wiki: 'Jeep Cherokee (KL)'
  },
  '2021_ford_bronco_2-door.glb': {
    variant: 'Bronco 2-door (2021)', status: 'Production', basis: 'unidentified',
    powertrain: 'ICE', fuel: 'Petrol', drivetrain: '4WD',
    note: 'Offered with a 2.3 L EcoBoost four-cylinder or a 2.7 L EcoBoost V6; the engine of this model is not stated.', wiki: 'Ford Bronco (sixth generation)'
  },
  '2023_byd_yangwang_u8.glb': {
    variant: 'Yangwang U8', status: 'Production', basis: 'official',
    powertrain: 'Range extender', engine: '2.0 L turbocharged inline-4 generator + four electric motors', cylinders: 'Inline-4', aspiration: 'Turbocharged', fuel: 'Petrol + electricity',
    motors: 'Four electric motors (one per wheel)', power_kw: 880, torque_nm: 1280, zero_100: 3.6, drivetrain: 'AWD',
    battery_kwh: 49.05, range_km: 180, range_cycle: 'electric-only, CLTC', wiki: 'Yangwang U8'
  },
  '2023_hyundai_mufasa.glb': {
    variant: 'Mufasa (Beijing Hyundai, China market)', status: 'Production', basis: 'unidentified',
    powertrain: 'ICE', fuel: 'Petrol', note: 'China-market crossover; specifications for the version depicted are not stated.'
  },
  '2023_jeep_wrangler_rubicon_392_20th_anniversary.glb': {
    variant: 'Wrangler Rubicon 392 20th Anniversary (2023)', status: 'Limited edition', basis: 'official',
    powertrain: 'ICE', engine: '6.4 L Hemi V8', displacement_cc: 6417, cylinders: 'V8', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 470, torque_lbft: 470, zero_60: 4.5, transmission: '8-speed automatic', gears: 8, drivetrain: '4WD', wiki: 'Jeep Wrangler (JL)'
  },
  '2024_bmw_x3_m40i.glb': {
    variant: 'X3 M40i (G01)', status: 'Production', basis: 'unidentified',
    powertrain: 'ICE', engine: '3.0 L turbocharged inline-6 (B58)', displacement_cc: 2998, cylinders: 'Inline-6', aspiration: 'Turbocharged', fuel: 'Petrol',
    transmission: '8-speed Steptronic automatic', gears: 8, drivetrain: 'AWD (xDrive)',
    note: 'Rated output differed by market and year (360 PS in Europe, 382 hp in the US); the market is not stated.', wiki: 'BMW X3'
  },
  '2024_gmc_hummer_ev_suv.glb': {
    variant: 'Hummer EV SUV Edition 1', status: 'Production', basis: 'official',
    powertrain: 'Electric', motors: 'Three electric motors (e4WD)', fuel: 'Electricity',
    power_hp: 830, zero_60: 3.5, drivetrain: 'AWD', range_km: 505, range_cycle: 'EPA',
    note: 'GMC quotes 11,500 lb-ft of torque measured at the wheels, which is not comparable with engine torque, so it is not listed.', wiki: 'GMC Hummer EV'
  },
  '2024_toyota_land_cruiser_250_first_edition.glb': {
    variant: 'Land Cruiser (250) First Edition (US)', status: 'Production', basis: 'official',
    powertrain: 'Hybrid', engine: '2.4 L turbocharged inline-4 hybrid (i-FORCE MAX)', displacement_cc: 2393, cylinders: 'Inline-4', aspiration: 'Turbocharged', fuel: 'Petrol',
    power_hp: 326, torque_lbft: 465, transmission: '8-speed automatic', gears: 8, drivetrain: 'Full-time 4WD', wiki: 'Toyota Land Cruiser Prado'
  },
  '2024_toyota_land_cruiser_lc300_vxr_409_tt.glb': {
    variant: 'Land Cruiser 300 VXR 3.5 twin-turbo (Middle East)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '3.5 L twin-turbocharged V6 (V35A-FTS)', displacement_cc: 3445, cylinders: 'V6', aspiration: 'Twin-turbocharged', fuel: 'Petrol',
    power_hp: 409, torque_nm: 650, transmission: '10-speed automatic', gears: 10, drivetrain: 'Full-time 4WD', wiki: 'Toyota Land Cruiser (J300)'
  },
  'punisher_mrap_v1.glb': {
    variant: '"Punisher" MRAP', status: 'Fictional / custom design', basis: 'fictional',
    note: 'A fictional armoured vehicle design with no real-world specification.'
  },

  /* ===================================================== MOTORCYCLES */
  'bmw_s1000rr_2019.glb': {
    variant: 'S 1000 RR (2019)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '999 cc inline-4 with ShiftCam', displacement_cc: 999, cylinders: 'Inline-4', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 207, power_kw: 152, power_rpm: 13500, torque_nm: 113, torque_rpm: '11,000', top_kmh: 299, top_q: '>',
    transmission: '6-speed', gears: 6, drivetrain: 'Chain, rear wheel', weight_kg: 197, weight_type: 'kerb (DIN, full tank)', wiki: 'BMW S1000RR'
  },
  'ducati_streetfighter_v4_s_2021.glb': {
    variant: 'Streetfighter V4 S (2021)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '1,103 cc Desmosedici Stradale V4', displacement_cc: 1103, cylinders: 'V4', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 208, power_kw: 153, power_rpm: 12750, torque_nm: 123, torque_rpm: '11,500', transmission: '6-speed with quickshifter', gears: 6,
    drivetrain: 'Chain, rear wheel', weight_kg: 178, weight_type: 'dry', wiki: 'Ducati Streetfighter'
  },
  '2021_kawasaki_ninja_h2r.glb': {
    variant: 'Ninja H2R', status: 'Track-only', basis: 'official',
    powertrain: 'ICE', engine: '998 cc supercharged inline-4', displacement_cc: 998, cylinders: 'Inline-4', aspiration: 'Supercharged', fuel: 'Petrol',
    power_ps: 310, power_kw: 228, power_rpm: 14000, power_note: '326 PS with ram-air', torque_nm: 165, torque_rpm: '12,500',
    transmission: '6-speed dog-ring', gears: 6, drivetrain: 'Chain, rear wheel', weight_kg: 216, weight_type: 'kerb', wiki: 'Kawasaki Ninja H2'
  },
  'mv_agusta_brutale_1000_serie_oro_2019.glb': {
    variant: 'Brutale 1000 Serie Oro', status: 'Limited production — 300 units', basis: 'official',
    powertrain: 'ICE', engine: '998 cc inline-4', displacement_cc: 998, cylinders: 'Inline-4', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_hp: 208, power_kw: 153, power_rpm: 13450, torque_nm: 116.5, torque_rpm: '11,000', top_kmh: 300, top_q: '>',
    transmission: '6-speed with quickshifter', gears: 6, drivetrain: 'Chain, rear wheel', weight_kg: 186, weight_type: 'dry', production: '300 units', wiki: 'MV Agusta Brutale'
  },
  'yamaha_yzf_2021.glb': {
    variant: 'YZF series (2021)', status: 'Production', basis: 'unidentified',
    powertrain: 'ICE', fuel: 'Petrol', drivetrain: 'Chain, rear wheel',
    note: 'Yamaha\'s YZF range spans the R3, R6, R7 and R1; the model shown is not identified by name.', wiki: 'Yamaha YZF-R1'
  },
  '2017_suzuki_gsx-r_600.glb': {
    variant: 'GSX-R600 (2017)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '599 cc inline-4', displacement_cc: 599, cylinders: 'Inline-4', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    transmission: '6-speed', gears: 6, drivetrain: 'Chain, rear wheel', note: 'Suzuki did not publish an output figure for this model in its main markets.', wiki: 'Suzuki GSX-R600'
  },
  '2025_yamaha_mt-09_sp_v4.glb': {
    variant: 'MT-09 SP (fourth generation, 2024–)', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '890 cc CP3 inline-3', displacement_cc: 890, cylinders: 'Inline-3', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 119, power_kw: 87.5, power_rpm: 10000, torque_nm: 93, torque_rpm: '7,000', transmission: '6-speed', gears: 6, drivetrain: 'Chain, rear wheel',
    note: '"V4" in the file name appears to denote the fourth generation — the MT-09 has a three-cylinder engine.', wiki: 'Yamaha MT-09'
  },
  'honda_cbr650r.glb': {
    variant: 'CBR650R', status: 'Production', basis: 'official',
    powertrain: 'ICE', engine: '649 cc inline-4', displacement_cc: 649, cylinders: 'Inline-4', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 95, power_kw: 70, power_rpm: 12000, transmission: '6-speed', gears: 6, drivetrain: 'Chain, rear wheel', wiki: 'Honda CBR650R'
  },
  'kawasaki_ninja_h2.glb': {
    variant: 'Ninja H2', status: 'Production', basis: 'unidentified',
    powertrain: 'ICE', engine: '998 cc supercharged inline-4', displacement_cc: 998, cylinders: 'Inline-4', aspiration: 'Supercharged', fuel: 'Petrol',
    transmission: '6-speed dog-ring', gears: 6, drivetrain: 'Chain, rear wheel',
    note: 'Output rose from 200 PS (2015–16) to 231 PS (2017 on); the model year is not stated.', wiki: 'Kawasaki Ninja H2'
  },

  /* ===================================================== CONCEPTS */
  '2013_lamborghini_egoista_concept.glb': {
    variant: 'Egoista', status: 'Concept — one-off', basis: 'concept',
    powertrain: 'ICE', engine: '5.2 L naturally aspirated V10', displacement_cc: 5204, cylinders: 'V10', aspiration: 'Naturally aspirated', fuel: 'Petrol',
    power_ps: 600, drivetrain: 'AWD', note: 'Single-seat concept built for Lamborghini\'s 50th anniversary.', wiki: 'Lamborghini Egoista'
  },
  '2020_bugatti_bolide_concept.glb': {
    variant: 'Bolide (2020 experimental concept)', status: 'Concept', basis: 'concept',
    powertrain: 'ICE', engine: '8.0 L quad-turbocharged W16', displacement_cc: 7993, cylinders: 'W16', aspiration: 'Quad-turbocharged', fuel: 'Petrol (110 octane)',
    power_ps: 1850, power_kw: 1362, torque_nm: 1850, top_kmh: 500, top_q: '>', top_note: 'simulated', drivetrain: 'AWD',
    weight_kg: 1240, weight_type: 'dry', note: 'Concept figures (some simulated). The later production Bolide was rated at 1,600 PS.', wiki: 'Bugatti Bolide'
  },
  '2021_lotus_e-r9_concept.glb': {
    variant: 'E-R9', status: 'Concept', basis: 'concept', powertrain: 'Electric', fuel: 'Electricity',
    note: 'Endurance-racer concept imagining a 2030 Le Mans car; no performance figures were published.', wiki: 'Lotus Cars'
  },
  'mercedes-benz_vision_avtr.glb': {
    variant: 'Vision AVTR', status: 'Concept', basis: 'concept',
    powertrain: 'Electric', motors: 'Four electric motors (one per wheel)', fuel: 'Electricity',
    power_kw: 350, power_q: '>', battery_kwh: 110, range_km: 700, range_cycle: 'concept target', drivetrain: 'AWD',
    note: 'Inspired by the film Avatar; graphene-based organic battery concept.'
  },
  '2003_peugeot_hoggar_concept.glb': {
    variant: 'Hoggar', status: 'Concept', basis: 'concept',
    powertrain: 'ICE', engine: 'Two 2.2 L HDi turbo-diesel inline-4 engines (one per axle)', displacement_cc: 2168, cylinders: '2 × Inline-4', aspiration: 'Turbocharged', fuel: 'Diesel',
    power_hp: 360, power_q: '≈', power_note: 'Two engines of about 180 bhp each; displacement is per engine', torque_nm: 800, drivetrain: 'AWD (one engine per axle)', wiki: 'Peugeot Hoggar Concept'
  },
  '2008_mazda_furai_concept.glb': {
    variant: 'Furai', status: 'Concept (running prototype)', basis: 'concept',
    powertrain: 'ICE', engine: '2.0 L three-rotor Wankel (20B), E100 ethanol', cylinders: 'Three-rotor', aspiration: 'Naturally aspirated', fuel: 'E100 ethanol',
    power_hp: 450, drivetrain: 'RWD', note: 'Built on a Courage C65 Le Mans prototype chassis; destroyed by fire in 2008.', wiki: 'Mazda Furai'
  },
  '2010_citroen_ds_survolt.glb': {
    variant: 'DS Survolt', status: 'Concept', basis: 'concept', powertrain: 'Electric', fuel: 'Electricity',
    note: 'Electric sports concept shown in 2010; Citroën\'s performance figures were concept targets.', wiki: 'Citroën Survolt'
  },
  '2011_mercedes-benz_silver_lightning_concept.glb': {
    variant: 'Silver Lightning', status: 'Design study', basis: 'fictional',
    note: 'An independent design study; not an official Mercedes-Benz model and without real specifications.'
  },
  '2012_mercedes-benz_ener-g-force_concept.glb': {
    variant: 'Ener-G-Force', status: 'Concept (design study)', basis: 'concept', powertrain: 'Fuel cell', fuel: 'Hydrogen',
    note: 'Mercedes-Benz design study for the 2012 Los Angeles Design Challenge (a future police off-roader); no performance figures.'
  },
  '2013_jaguar_c-x75_concept.glb': {
    variant: 'C-X75 hybrid prototype', status: 'Prototype (production cancelled)', basis: 'concept',
    powertrain: 'Plug-in hybrid', engine: '1.6 L turbocharged and supercharged inline-4 + two electric motors', displacement_cc: 1600, cylinders: 'Inline-4',
    aspiration: 'Turbocharged and supercharged', fuel: 'Petrol + electricity', power_ps: 850, power_note: 'Combined output of the prototype',
    drivetrain: 'AWD', note: 'The 2010 show car used gas micro-turbines; the 2013 prototypes switched to this four-cylinder hybrid.', wiki: 'Jaguar C-X75'
  },
  '2016_mclaren_mp4-x.glb': {
    variant: 'MP4-X', status: 'Design concept', basis: 'fictional',
    note: 'A McLaren design study imagining a future Formula One car; not a real car.'
  },
  '2017_automobili_pininfarina_h2_speed_concept.glb': {
    variant: 'H2 Speed', status: 'Concept', basis: 'concept',
    powertrain: 'Fuel cell', motors: 'Electric motors fed by a hydrogen fuel cell (GreenGT)', fuel: 'Hydrogen',
    note: 'Track-only hydrogen concept developed with GreenGT. Performance figures could not be verified, so none are shown.', wiki: 'Pininfarina H2 Speed'
  },
  '2018_inferno_exotic_car_settimo_cerchio_concept.glb': {
    variant: 'Settimo Cerchio', status: 'Concept', basis: 'concept', note: 'No verified specification has been published.'
  },
  '2018_mclaren_x2.glb': {
    variant: 'X2', status: 'Concept / design study', basis: 'concept', note: 'No official specification has been published for this design.'
  },
  '2021_lexus_bev_sport_concept.glb': {
    variant: 'Electrified Sport (BEV Sport) concept', status: 'Concept', basis: 'concept', powertrain: 'Electric', fuel: 'Electricity',
    note: 'Lexus spoke of 0–100 km/h "in the low two-second range" and a range above 700 km with solid-state batteries — concept targets only.', wiki: 'Lexus'
  },
  '2021_pininfarina_teorema_concept.glb': {
    variant: 'Teorema', status: 'Virtual concept', basis: 'concept', powertrain: 'Electric', fuel: 'Electricity',
    note: 'A virtual-reality design concept; no performance figures.'
  },
  '2023_mercedes-benz_vision_one-eleven_concept.glb': {
    variant: 'Vision One-Eleven', status: 'Concept', basis: 'concept', powertrain: 'Electric', motors: 'Axial-flux electric motors (YASA)', fuel: 'Electricity',
    note: 'Homage to the 1970 C 111 experimental cars; no output figures were published.', wiki: 'Mercedes-Benz C111'
  },
  '2023_porsche_mission_x_concept.glb': {
    variant: 'Mission X', status: 'Concept', basis: 'concept', powertrain: 'Electric', fuel: 'Electricity',
    note: 'Porsche stated targets only: a power-to-weight ratio of about 1 PS per kg, 900-volt charging and more downforce than the 911 GT3 RS.'
  },
  'free_cyberpunk_hovercar.glb': {
    variant: 'Hovercar', status: 'Fictional', basis: 'fictional', note: 'A fictional science-fiction vehicle.'
  },
  'mclaren_ultimate_vision_gt.glb': {
    variant: 'Ultimate Vision Gran Turismo', status: 'Virtual car (Gran Turismo Sport)', basis: 'fictional',
    note: 'Designed for the Gran Turismo video game; its quoted figures are in-game values, not real-world data.'
  }
};

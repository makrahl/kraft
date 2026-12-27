/* Kraft – Übungspool und Neuro-Inhalte */

const CATS = ['Push', 'Pull', 'Schulter & Arme', 'Beine', 'Hüfte & Po', 'Power', 'Core', 'Nacken & Haltung', 'Rudern', 'Bouldern', 'Klettern', 'Sonstiges'];

/* type: kg = Gewicht × Wdh. · bw = Körpergewicht (+ Zusatz-kg) · reps = nur Wdh. · time = halten (Sekunden)
         cardio = Strecke + Zeit · carry = Gewicht × Strecke · hall = Route + Grad 1–8 (Boulderhalle)
         uiaa = Route + UIAA-Grad · boulder = Route + Fontainebleau-Grad
   side = pro Seite */
const POOL = [
  // Push
  { id: 'bankdruecken', name: 'Bankdrücken', cat: 'Push', type: 'kg',
    desc: 'Rückenlage, Schulterblätter zusammen, Stange kontrolliert zur unteren Brust und kraftvoll hochdrücken.' },
  { id: 'schraegbank', name: 'Schrägbankdrücken (KH)', cat: 'Push', type: 'kg',
    desc: 'Bank auf ca. 30°, Kurzhanteln auf Brusthöhe senken und über der Schulter zusammenführen.' },
  { id: 'dips', name: 'Dips', cat: 'Push', type: 'bw',
    desc: 'Am Barren stützen, Oberkörper leicht nach vorne, Ellbogen bis ca. 90° beugen und hochdrücken. Assistiert mit Band oder Maschine (Hilfe als Minus-kg eintragen).' },

  // Pull
  { id: 'klimmzug', name: 'Klimmzug eng/weit', cat: 'Pull', type: 'bw',
    desc: 'Aus dem Hang mit gestreckten Armen das Kinn über die Stange ziehen. Satzweise engen und weiten Griff abwechseln.' },
  { id: 'klimmzug-negativ', name: 'Klimmzüge / Negative', cat: 'Pull', type: 'bw',
    desc: 'Mit Sprung oder Hocker in die obere Position, dann 3–5 s kontrolliert absenken. Sobald möglich: volle Klimmzüge.' },
  { id: 'rudern-einarmig', name: 'Rudern einarmig (KH)', cat: 'Pull', type: 'kg', side: true,
    desc: 'Eine Hand und ein Knie auf der Bank, Rücken gerade, Hantel zur Hüfte ziehen, Ellbogen nah am Körper.' },

  // Schulter & Arme
  { id: 'schulterdruecken', name: 'Schulterdrücken stehend', cat: 'Schulter & Arme', type: 'kg',
    desc: 'Hanteln oder Stange auf Schulterhöhe, Bauch und Gesäß fest, gerade über den Kopf drücken, kein Hohlkreuz.' },
  { id: 'trizeps-overhead', name: 'Trizeps Overhead (KH)', cat: 'Schulter & Arme', type: 'kg',
    desc: 'Kurzhantel hinter dem Kopf strecken, Ellbogen zeigen nach vorne-oben.' },
  { id: 'hammercurl', name: 'Bizeps Hammercurl', cat: 'Schulter & Arme', type: 'kg',
    desc: 'Kurzhanteln mit neutralem Griff (Daumen oben) beugen, Ellbogen bleiben am Körper.' },
  { id: 'farmers-carry', name: "Farmer's Carry", cat: 'Schulter & Arme', type: 'carry',
    desc: 'Schwere Hanteln seitlich tragen, aufrecht und ruhig gehen, Schultern nicht hochziehen. Gewicht pro Hand eintragen.' },

  // Beine
  { id: 'kniebeuge', name: 'Kniebeuge', cat: 'Beine', type: 'kg',
    desc: 'Füße schulterbreit, Knie folgen den Zehen, Rücken neutral, bis etwa Oberschenkel parallel absenken. Kniefreundliche Tiefe wählen.' },
  { id: 'beinpresse-einbeinig', name: 'Beinpresse einbeinig', cat: 'Beine', type: 'kg', side: true,
    desc: 'Ein Fuß mittig auf der Platte, kontrolliert beugen ohne das Becken abzurollen, dann strecken, Knie nicht durchdrücken.' },
  { id: 'bulgarian', name: 'Bulgarian Split Squat', cat: 'Beine', type: 'kg', side: true,
    desc: 'Hinterer Fuß auf der Bank, vorderes Knie über dem Fuß, senkrecht absenken. Tiefe so wählen, dass das Knie schmerzfrei bleibt.' },
  { id: 'step-ups', name: 'Step-Ups explosiv', cat: 'Beine', type: 'kg', side: true,
    desc: 'Fuß auf eine Kiste, kraftvoll hochdrücken, oben kurz stabil stehen, kontrolliert absteigen.' },
  { id: 'walking-lunges', name: 'Walking Lunges (KH)', cat: 'Beine', type: 'kg', side: true,
    desc: 'Großer Schritt nach vorne, hinteres Knie Richtung Boden, aus dem vorderen Bein in den nächsten Schritt.' },
  { id: 'wadenheben', name: 'Wadenheben einbeinig', cat: 'Beine', type: 'bw', side: true,
    desc: 'Auf einer Stufe, Ferse tief, ganz hoch auf den Ballen, oben 1–2 s halten.' },
  { id: 'wandsitzen', name: 'Wandsitzen', cat: 'Beine', type: 'time',
    readyText: 'Bereit: tiefer sitzen',
    desc: 'Rücken flach an der Wand, Füße schulterbreit, Knie über den Fersen. Der Kniewinkel bestimmt die Schwierigkeit: höher = leichter, Oberschenkel parallel = schwer. Ruhig weiteratmen, kein Pressen.' },

  // Hüfte & Po
  { id: 'kreuzheben', name: 'Kreuzheben', cat: 'Hüfte & Po', type: 'kg',
    desc: 'Stange nah am Schienbein, Rücken neutral, aus Hüfte und Beinen aufrichten. Trap Bar ist rückenfreundlicher.' },
  { id: 'rdl-einbeinig', name: 'Rumänisches Kreuzheben einbeinig (KH)', cat: 'Hüfte & Po', type: 'kg', side: true,
    desc: 'Auf einem Bein, Hüfte nach hinten schieben, Oberkörper und freies Bein bilden eine Linie, Knie leicht gebeugt.' },
  { id: 'hamstring-curl-band', name: 'Standing Hamstring Curl (Band)', cat: 'Hüfte & Po', type: 'reps', side: true,
    desc: 'Band am Knöchel, im Stand die Ferse Richtung Gesäß ziehen, Oberschenkel bleibt senkrecht.' },
  { id: 'glute-bridge-einbeinig', name: 'Glute Bridge einbeinig + Iso-Hold', cat: 'Hüfte & Po', type: 'bw', side: true,
    desc: 'Rückenlage, ein Fuß aufgestellt, Becken hochdrücken, oben 10 s halten, Becken bleibt waagerecht.' },
  { id: 'kb-swings', name: 'Kettlebell Swings', cat: 'Hüfte & Po', type: 'kg',
    desc: 'Hüftbewegung: Kettlebell zwischen die Beine schwingen, Hüfte explosiv strecken, Arme nur führen. Rücken neutral.' },
  { id: 'hyperextension', name: 'Rückenstrecker (Hyperextension)', cat: 'Hüfte & Po', type: 'bw',
    desc: 'Hüfte auf dem Polster, Oberkörper kontrolliert senken und bis zur Körperlinie anheben, nicht überstrecken.' },

  // Power
  { id: 'box-broad-jumps', name: 'Box Jumps + Broad Jumps', cat: 'Power', type: 'reps',
    desc: 'Beidbeinig auf eine Kiste bzw. weit nach vorne springen, weich und leise landen, Knie über den Füßen.' },

  // Core
  { id: 'extended-plank', name: 'Extended Plank', cat: 'Core', type: 'time',
    desc: 'Liegestützposition, Körper in einer Linie, Hände weiter vor den Schultern – deutlich schwerer als die normale Plank.' },
  { id: 'hollow-hold', name: 'Extended Hollow Hold', cat: 'Core', type: 'time',
    desc: 'Rückenlage, Arme über den Kopf, gestreckte Beine leicht anheben, unterer Rücken bleibt am Boden (Schalenform).' },
  { id: 'plank', name: 'Plank', cat: 'Core', type: 'time',
    desc: 'Unterarmstütz, Körper in einer Linie, Bauch und Gesäß fest.' },
  { id: 'copenhagen', name: 'Copenhagen Plank', cat: 'Core', type: 'time', side: true,
    desc: 'Seitlage, oberes Bein auf Bank oder Stuhl, Fuß flektiert, Hüfte anheben. Leichter: unteren Fuß am Boden lassen.' },
  { id: 'side-plank', name: 'Side Plank', cat: 'Core', type: 'time', side: true,
    desc: 'Seitstütz auf dem Unterarm, Körper in einer Linie.' },
  { id: 'pallof', name: 'Pallof Press', cat: 'Core', type: 'reps', side: true,
    desc: 'Seitlich zum Band oder Kabel, Griff vor der Brust nach vorne strecken, ohne dass der Rumpf sich mitdreht.' },
  { id: 'dead-bug', name: 'Dead Bug', cat: 'Core', type: 'reps',
    desc: 'Rückenlage, Arme senkrecht, Knie 90°; gegengleich Arm und Bein strecken, unterer Rücken bleibt am Boden.' },
  { id: 'bird-dog', name: 'Bird-Dog', cat: 'Core', type: 'reps', side: true,
    desc: 'Vierfüßlerstand, gegengleich Arm und Bein strecken, Rücken bleibt ruhig und gerade.' },
  { id: 'plank-schulterklopfen', name: 'Plank mit Schulterklopfen', cat: 'Core', type: 'time',
    desc: 'Liegestützposition, abwechselnd mit einer Hand die Gegenschulter berühren, Hüfte bleibt ruhig.' },
  { id: 'side-plank-rotation', name: 'Side Plank Rotation', cat: 'Core', type: 'reps', side: true,
    desc: 'Seitstütz auf dem Unterarm, oberen Arm unter dem Körper durchführen und wieder öffnen.' },
  { id: 'glute-bridge-march', name: 'Glute Bridge March', cat: 'Core', type: 'reps', side: true,
    desc: 'In der Brückenposition abwechselnd ein Knie anheben, ohne dass das Becken absinkt oder kippt.' },

  // Nacken & Haltung
  { id: 'chin-tuck', name: 'Chin Tuck (kraniozervikale Flexion)', cat: 'Nacken & Haltung', type: 'time',
    desc: 'Rückenlage oder Sitz, Kinn einziehen wie ein leises Ja-Nicken, Hinterkopf bleibt lang, 10 s halten. Kräftigt die tiefen Nackenbeuger.' },
  { id: 'zervikale-retraktion', name: 'Zervikale Retraktion im Sitzen', cat: 'Nacken & Haltung', type: 'reps',
    desc: 'Im Sitzen das Kinn waagerecht nach hinten schieben (Doppelkinn), kurz halten, lösen.' },
  { id: 'nacken-iso', name: 'Isometrische Nackenübung (4 Richtungen)', cat: 'Nacken & Haltung', type: 'time',
    desc: 'Hand gegen Stirn, Hinterkopf und beide Seiten drücken, der Kopf hält dagegen, ohne sich zu bewegen. Je 10 s, mittlerer Druck.' },
  { id: 'aussenrotation-band', name: 'Außenrotation Schulter (Band)', cat: 'Nacken & Haltung', type: 'reps',
    desc: 'Ellbogen 90° gebeugt am Körper fixiert, Unterarm gegen den Bandzug langsam nach außen drehen.' },

  // Rudern
  { id: 'rower-pyramide', name: 'WaterRower Pyramide', cat: 'Rudern', type: 'cardio',
    desc: 'Abschnitte mit erst steigender, dann fallender Distanz, kurze Erholung dazwischen. Gleichmäßig beginnen, nicht im ersten Abschnitt überziehen. Pro Abschnitt Meter und Zeit eintragen.' },
  { id: 'rower-500', name: 'WaterRower 500 m all-out', cat: 'Rudern', type: 'cardio',
    desc: '500 m so schnell wie möglich: zügig in den Rhythmus, die letzten 150 m alles geben.' },
  { id: 'rower-intervalle', name: 'WaterRower Intervalle', cat: 'Rudern', type: 'cardio',
    desc: 'Zügige Abschnitte im Wechsel mit lockeren Erholungsphasen. Technik: Beine – Rumpf – Arme, zurück in umgekehrter Reihenfolge. Pro Intervall Meter und Zeit eintragen.' },
  { id: 'rower-zone2', name: 'WaterRower locker (Zone 2)', cat: 'Rudern', type: 'cardio',
    desc: 'Gleichmäßig in Zone 2 (60–70 % HFmax) rudern, z. B. 5 Min einrudern oder 10 Min auslaufen.' },

  // Bouldern
  { id: 'bouldern', name: 'Bouldern', cat: 'Bouldern', type: 'hall',
    desc: 'Mit leichten Routen aufwärmen, dann steigern. Vor dem Einstieg Griffe und Tritte ansehen, aus den Beinen schieben und die Arme möglichst lang lassen. Zwischen schweren Versuchen ausreichend pausieren. Pro Route Name oder Farbe, Grad (1 = leicht, 8 = schwer) und Ergebnis eintragen.' },

  // Klettern
  { id: 'klettern', name: 'Klettern', cat: 'Klettern', type: 'uiaa',
    desc: 'Vor dem Start Partnercheck: Gurt, Knoten und Sicherungsgerät gegenseitig prüfen. Mit leichten Routen aufwärmen, aus den Beinen schieben, Arme lang lassen und an guten Griffen ausschütteln. Pro Route Name oder Farbe, UIAA-Grad und Ergebnis eintragen.' },
];


/* ---------- Neuro (Lars Lienhard) ---------- */
const NEURO_SYSTEMS = ['Propriozeption', 'Gleichgewicht', 'Augen', 'Kraft'];

const NEURO_POOL = [
  { name: 'Kreuzkoordination', system: 'Propriozeption', page: 'S. 40',
    desc: 'Im Stand abwechselnd rechtes Knie zur linken Hand und linkes Knie zur rechten Hand führen, rhythmisch, 30–60 s.' },
  { name: 'Nervdehnung (Nervengleiten)', system: 'Propriozeption', page: 'S. 42 ff.',
    desc: 'Eine Gelenkkette so einstellen, dass ein Nerv leicht gespannt ist (z. B. Bein gestreckt, Fuß angezogen), dann mit kleinen Bewegungen von Kopf oder Fuß sanft hin und her gleiten. Kein Schmerz, kein Kribbeln.' },
  { name: 'Neuro-Mobility Schulter/BWS', system: 'Propriozeption', page: 'ab S. 53',
    desc: 'Schulter bzw. Brustwirbelsäule isoliert in langsamen, möglichst großen Kreisen bewegen, der übrige Körper bleibt ruhig unter Spannung. 3–5 Kreise je Richtung.' },
  { name: 'Neuro-Mobility Sprunggelenk/Knie/Hüfte', system: 'Propriozeption', page: 'ab S. 53',
    desc: 'Ein Gelenk isoliert in langsamen, möglichst großen Kreisen bewegen, der übrige Körper bleibt ruhig unter Spannung. 3–5 Kreise je Richtung.' },
  { name: 'Kopfnicken und Kopfdrehen', system: 'Gleichgewicht', page: 'ab S. 125',
    desc: 'Stabiler Stand, Kopf 10× ruhig auf und ab, dann 10× nach links und rechts bewegen. Reizt das Gleichgewichtsorgan.' },
  { name: 'Einbeinstand mit Kopfdrehen', system: 'Gleichgewicht', page: 'ab S. 134',
    desc: 'Auf einem Bein stehen und den Kopf langsam nach links und rechts drehen, 30 s je Seite. Schwerer: Augen schließen oder auf dem Balance Board.' },
  { name: 'Balance Board', system: 'Gleichgewicht', page: '',
    desc: 'Beidbeinig auf dem Board stehen und die Mitte halten. Steigerung: Augen schließen, Kopf bewegen, einbeinig.' },
  { name: 'Gleichgewicht Fortgeschritten', system: 'Gleichgewicht', page: 'ab S. 145',
    desc: 'Varianten aus dem Fortgeschrittenentraining, wenn eine Übung 2 Wochen keinen Zuwachs im Retest mehr bringt.' },
  { name: 'Blickstabilisierung', system: 'Augen', page: '',
    desc: 'Daumen auf Armlänge fixieren, Kopf nicken oder drehen, der Daumen bleibt scharf. 20–30 s, Tempo langsam steigern.' },
  { name: 'Sakkaden', system: 'Augen', page: 'ab S. 180',
    desc: 'Zwei Punkte schulterbreit vor dir (z. B. beide Daumen). Blick schnell zwischen ihnen wechseln, Kopf bleibt ruhig, 20–30 s.' },
  { name: 'Blickfolge', system: 'Augen', page: 'ab S. 180',
    desc: 'Einen Finger langsam waagerecht, senkrecht, diagonal oder in einer Acht bewegen, die Augen folgen, der Kopf bleibt ruhig. Langsam ausgeführt beruhigend.' },
  { name: 'Konvergenz / Divergenz', system: 'Augen', page: 'ab S. 172',
    desc: 'Einen Stift von Armlänge langsam zur Nasenspitze führen, bis er doppelt erscheint, dann zurück. 8–10 Wiederholungen.' },
  { name: 'Augen Fortgeschritten', system: 'Augen', page: 'ab S. 207',
    desc: 'Varianten aus dem Fortgeschrittenentraining, wenn eine Übung 2 Wochen keinen Zuwachs im Retest mehr bringt.' },
  { name: 'Isometrie (Block A)', system: 'Kraft', page: '„Kraft beginnt im Gehirn“ ab S. 207',
    desc: '2–3 isometrische Sätze pro Krafteinheit an der schwächsten Stelle einer Hauptübung.' },
  { name: 'Loaded Mobility (Block B)', system: 'Kraft', page: '„Kraft beginnt im Gehirn“ ab S. 247',
    desc: 'Ersetzt 1–2 Dehnübungen im Cool-down.' },
  { name: 'Unilateral/bilateral (Block C)', system: 'Kraft', page: '„Kraft beginnt im Gehirn“ ab S. 281',
    desc: 'Pro Krafttag eine Hauptübung einseitig, kniefreundlich.' },
  { name: 'Reflexive Kraft (Block D)', system: 'Kraft', page: '„Kraft beginnt im Gehirn“ ab S. 35',
    desc: '1–2 Stabilisationsübungen vor den schweren Sätzen.' },
];

const NEURO_TESTS = [
  { id: 'vorbeuge', name: 'Rumpfvorbeuge', checks: 'Beweglichkeit hintere Kette', unit: 'cm',
    desc: 'Füße hüftbreit, Knie gestreckt, langsam mit gestreckten Armen nach unten rollen. Abstand Fingerspitzen–Boden in cm messen, nicht nachfedern.' },
  { id: 'einbein', name: 'Einbeinstand, Augen zu', checks: 'Gleichgewicht', unit: 's',
    desc: 'Auf einem Bein stehen, Hände in die Hüfte, Augen schließen. Zeit stoppen, bis das Standbein springt oder der Fuß absetzt (max. 30 s je Seite).' },
  { id: 'rotation', name: 'Rumpfrotation', checks: 'Beweglichkeit WS/Hüfte', unit: '',
    desc: 'Füße fest, Arme vor der Brust verschränkt, Oberkörper und Kopf maximal nach hinten drehen. Merken, welcher Punkt an der Wand noch sichtbar ist.' },
  { id: 'kraftcheck', name: 'Kraft-Check', checks: 'Kraftentfaltung', unit: '',
    desc: 'Einen leichten Aufwärmsatz einer Hauptübung (z. B. 3 Wdh. Bankdrücken oder Kniebeuge) machen und bewerten: leichter, gleich oder schwerer als beim ersten Mal.' },
];

/* 24-Wochen-Plan: Neuro-Schwerpunkt und Besonderheiten */
const PLAN_WEEKS = [
  null,
  { focus: 'Screening: Propriozeption', phase: 1, pages: 'Kreuzkoordination S. 40, Nervdehnungen S. 42, Neuro-Mobility ab S. 53' },
  { focus: 'Screening: Gleichgewicht', phase: 1, pages: 'Vorbereitende Übungen S. 125, Basistraining S. 134' },
  { focus: 'Screening: Augen', phase: 1, pages: 'Vorbereitende Übungen S. 172, Basistraining S. 180' },
  { focus: 'Screening: Nachtest, Top-Liste festlegen', phase: 1, pages: 'Kandidaten aus Woche 1–3 an einem zweiten Tag bestätigen' },
  { focus: 'Phase 2: tägliche Routine', phase: 2, deload: true },
  { focus: 'Phase 2: tägliche Routine', phase: 2 },
  { focus: 'Phase 2: tägliche Routine', phase: 2 },
  { focus: 'Phase 2: tägliche Routine', phase: 2, retest: true },
  { focus: 'Phase 3, Block A: Isometrie', phase: 3 },
  { focus: 'Phase 3, Block A: Isometrie', phase: 3, deload: true },
  { focus: 'Phase 3, Block A: Isometrie', phase: 3 },
  { focus: 'Phase 3, Block A: Isometrie', phase: 3, retest: true },
  { focus: 'Phase 3, Block B: Loaded Mobility', phase: 3 },
  { focus: 'Phase 3, Block B: Loaded Mobility', phase: 3 },
  { focus: 'Phase 3, Block B: Loaded Mobility', phase: 3, deload: true },
  { focus: 'Phase 3, Block B: Loaded Mobility', phase: 3, retest: true },
  { focus: 'Phase 3, Block C: unilateral', phase: 3 },
  { focus: 'Phase 3, Block C: unilateral', phase: 3 },
  { focus: 'Phase 3, Block C: unilateral', phase: 3 },
  { focus: 'Phase 3, Block C: unilateral', phase: 3, deload: true, retest: true },
  { focus: 'Phase 3, Block D: reflexive Kraft', phase: 3 },
  { focus: 'Phase 3, Block D: reflexive Kraft', phase: 3 },
  { focus: 'Phase 3, Block D: reflexive Kraft', phase: 3 },
  { focus: 'Phase 3, Block D: reflexive Kraft', phase: 3, retest: true },
];

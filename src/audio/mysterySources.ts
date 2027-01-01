export interface SourceReferenceLink {
  labelIt: string;
  labelEn: string;
  url: string;
}

export interface MysterySourceEntry {
  citation: string;
  url?: string;
  links?: SourceReferenceLink[];
  titleIt: string;
  titleEn: string;
  findingIt: string;
  findingEn: string;
  appNoteIt: string;
  appNoteEn: string;
}

export const MYSTERY_SOURCES: Record<string, MysterySourceEntry> = {
  'kings-chamber': {
    citation: 'Tom Danley (1996); John Stuart Reid — Giza Acoustics Surveys',
    url: 'https://scholar.google.com/scholar?q=Tom+Danley+King+Chamber+Giza+acoustics+117+Hz',
    links: [
      {
        labelIt: 'Tom Danley (1996) — Sweep acustici & risonanza ~117 Hz / ~16 Hz nella Camera del Re',
        labelEn: "Tom Danley (1996) — Acoustic sweeps & ~117 Hz / ~16 Hz King's Chamber resonance",
        url: 'https://scholar.google.com/scholar?q=Tom+Danley+King+Chamber+Giza+acoustics+117+Hz',
      },
      {
        labelIt: 'John Stuart Reid (1997) — Esperimenti cimatici sul sarcofago in granito di Cheope',
        labelEn: 'John Stuart Reid (1997) — Giza granite sarcophagus cymatic resonance tests',
        url: 'https://scholar.google.com/scholar?q=John+Stuart+Reid+Great+Pyramid+King+Chamber+acoustics',
      },
    ],
    titleIt: 'Risonanza acustica nella Camera del Re (Cheope)',
    titleEn: "King's Chamber Granite Acoustic Resonance (Khufu)",
    findingIt:
      'Misure sul campo con impulsi e sweep hanno rilevato una risonanza marcata attorno a ~117 Hz nel sarcofago in granito e modi propri della stanza tra ~117 e 121 Hz (oltre a modi infrasonici attorno a ~16 Hz).',
    findingEn:
      'Field impulse and sweep tests measured strong granite coffer resonance near ~117 Hz and primary rectangular room eigenmodes between ~117 and 121 Hz, alongside sub-20 Hz infrasonic structural coupling.',
    appNoteIt:
      'Lo shader modella i rapporti metrici 10.47 × 5.81 × 5.23 m, il fiume FDTD attraversa camera e pozzo inferiore, e l’audio usa un riverbero in granito da ~1.9 s.',
    appNoteEn:
      'Shader models the 10.47 × 5.81 × 5.23 m granite chamber ratios, FDTD couples both upper chamber and lower shaft, and Web Audio applies a ~1.9 s granite Convolver impulse.',
  },
  'studio-malanga-khafre': {
    citation: 'Filippo Biondi & Corrado Malanga — SAR Doppler Tomography (2022–2025)',
    url: 'https://arxiv.org/abs/2208.00811',
    links: [
      {
        labelIt: 'Biondi & Malanga (arXiv 2208.00811) — Preprint Tomografia Doppler SAR su Giza',
        labelEn: 'Biondi & Malanga (arXiv 2208.00811) — Giza SAR Doppler Tomography Preprint',
        url: 'https://arxiv.org/abs/2208.00811',
      },
      {
        labelIt: 'MDPI Remote Sensing (DOI: 10.3390/rs14205231 — nota editoriale / ritrattazione)',
        labelEn: 'MDPI Remote Sensing (DOI: 10.3390/rs14205231 — journal article & retraction notice)',
        url: 'https://doi.org/10.3390/rs14205231',
      },
    ],
    titleIt: 'Tomografia Doppler SAR sotto la Piramide di Chefren',
    titleEn: 'Synthetic Aperture Radar Doppler Tomography beneath Khafre',
    findingIt:
      'Lo studio utilizza micro-vibrazioni sismiche ambientali rilevate via satellite SAR (banda X), non registrazioni microfoniche acustiche dentro le camere sotterranee (l’articolo su Remote Sensing 2022 è stato successivamente contestato e ritrattato).',
    findingEn:
      'Relies on satellite X-band SAR Doppler micro-motion tomography rather than in-situ microphone acoustic recordings inside the subterranean structures (the 2022 Remote Sensing article was later disputed and retracted).',
    appNoteIt:
      'Etichettato come Mappatura Simbolica: 117 Hz richiama il riferimento egizio di Giza mentre le particelle seguono i 5 pozzi a spirale e le camere sotterranee descritte dal modello.',
    appNoteEn:
      'Tagged Symbolic Mapping: 117 Hz references Giza acoustics while particles channel through the 5 vertical spiral shafts and lower cubic chambers described in the model.',
  },
  'malanga-spirals': {
    citation: 'Filippo Biondi & Corrado Malanga — SAR Subterranean Micro-vibrations',
    url: 'https://arxiv.org/abs/2208.00811',
    links: [
      {
        labelIt: 'Biondi & Malanga (arXiv 2208.00811) — Tomografia SAR e micro-vibrazioni',
        labelEn: 'Biondi & Malanga (arXiv 2208.00811) — SAR Tomography & micro-vibrations',
        url: 'https://arxiv.org/abs/2208.00811',
      },
      {
        labelIt: 'MDPI Remote Sensing (DOI: 10.3390/rs14205231 — pubblicazione e revisione critica)',
        labelEn: 'MDPI Remote Sensing (DOI: 10.3390/rs14205231 — published paper & retraction notice)',
        url: 'https://doi.org/10.3390/rs14205231',
      },
    ],
    titleIt: 'Micro-vibrazioni sismiche a bassa frequenza nei pozzi sotto Chefren',
    titleEn: 'Low-Frequency Micro-Vibrations in Khafre Subterranean Shafts',
    findingIt:
      'I dati SAR interpretano oscillazioni meccaniche terrestri molto lente nei presunti pozzi verticali; non esistono misure sonore dirette con microfoni in loco.',
    findingEn:
      'SAR interpretation evaluates slow seismic micro-oscillations along vertical spiral shafts; no direct acoustic microphone recordings exist on site.',
    appNoteIt:
      'Mappato a 7.83 Hz con propagazione guidata lungo le 5 colonne verticali fino alle camere inferiori.',
    appNoteEn:
      'Mapped at 7.83 Hz with waveguide standing waves channeled vertically along the 5 subterranean spiral columns.',
  },
  'laser-vibrometry-sphere': {
    citation: 'Chladni (1787); Scanning Laser Doppler Vibrometry (SLDV) Literature',
    url: 'https://en.wikipedia.org/wiki/Chladni_figures',
    links: [
      {
        labelIt: 'E. F. F. Chladni (1787) — Teoria delle figure nodali acustiche',
        labelEn: 'E. F. F. Chladni (1787) — Theory of acoustic nodal figures',
        url: 'https://en.wikipedia.org/wiki/Chladni_figures',
      },
      {
        labelIt: 'Scanning Laser Doppler Vibrometry (SLDV) — Studi sperimentali su membrane',
        labelEn: 'Scanning Laser Doppler Vibrometry (SLDV) — Membrane experimental literature',
        url: 'https://scholar.google.com/scholar?q=Scanning+Laser+Doppler+Vibrometry+circular+membrane+nodal',
      },
    ],
    titleIt: 'Vibrometria Laser su Membrane e Gusci Oscillanti',
    titleEn: 'Laser Doppler Vibrometry on Oscillating Membranes & Shells',
    findingIt:
      'Esperimenti ottici e acustici misurano direttamente le linee nodali di spostamento zero su lamine e membrane circolari/sferiche eccitate con onde sinusoidali pure.',
    findingEn:
      'Optical SLDV experiments directly map zero-displacement nodal contours across acoustic membranes and curved shells driven by pure sine excitation.',
    appNoteIt:
      'Equivale alla vista sferica standard o alla Piastra di Chladni circolare con funzioni di Bessel.',
    appNoteEn:
      'Directly matches the 3D Sphere Orb and circular Bessel plate nodal projection.',
  },
  'giza-complex': {
    citation: 'Petrie (1883); Lehner — Giza Plateau Architectural Survey',
    url: 'https://scholar.google.com/scholar?q=Giza+pyramid+granite+chamber+acoustics',
    links: [
      {
        labelIt: 'W. M. Flinders Petrie (1883) — The Pyramids and Temples of Gizeh (Archive.org)',
        labelEn: 'W. M. Flinders Petrie (1883) — Pyramids and Temples of Gizeh (Archive.org)',
        url: 'https://archive.org/details/pyramidsandtemp00petrgoog',
      },
      {
        labelIt: 'Studi acustici sulle camere interne della Piana di Giza (Scholar)',
        labelEn: 'Giza Plateau chamber acoustics literature (Scholar)',
        url: 'https://scholar.google.com/scholar?q=Giza+pyramid+granite+chamber+acoustics',
      },
    ],
    titleIt: 'Geometria comparata dell’Altopiano di Giza (3 Piramidi)',
    titleEn: 'Giza Plateau Architectural Layout (Khufu, Khafre, Menkaure)',
    findingIt:
      'La letteratura archeologica documenta le dimensioni e gli allineamenti delle tre piramidi all’aperto; non esiste alcuna risonanza acustica unitaria dell’altopiano a 117 Hz.',
    findingEn:
      'Surveys establish exact spacing and geometry of all three pyramids; no single open-air 117 Hz plateau resonance exists (that peak belongs strictly inside Cheops).',
    appNoteIt:
      'Corretto in Mappatura Simbolica: visualizzazione d’insieme delle 3 piramidi con riferimento storico a 117 Hz.',
    appNoteEn:
      'Corrected to Symbolic Mapping: full plateau geometry view paired with Cheops 117 Hz reference.',
  },
  'bent-pyramid': {
    citation: 'Perring & Vyse; Ahmed Fakhry (1959) — Dahshur Architectural Surveys',
    url: 'https://scholar.google.com/scholar?q=Bent+Pyramid+Dahshur+internal+acoustics',
    links: [
      {
        labelIt: 'Ahmed Fakhry (1959) — Monumenti di Snefru a Dahshur (rilievi interni)',
        labelEn: 'Ahmed Fakhry (1959) — The Monuments of Sneferu at Dahshur',
        url: 'https://scholar.google.com/scholar?q=Ahmed+Fakhry+Monuments+of+Sneferu+Dahshur+Bent+Pyramid',
      },
      {
        labelIt: 'Architettura a doppia pendenza (54° → 43°) — Piramide Romboidale',
        labelEn: 'Double-slope architecture (54° → 43°) — Bent Pyramid overview',
        url: 'https://en.wikipedia.org/wiki/Bent_Pyramid',
      },
    ],
    titleIt: 'Architettura a doppia pendenza della Piramide Romboidale (Snefru)',
    titleEn: 'Double-Slope Architecture of Sneferu’s Bent Pyramid',
    findingIt:
      'Esistono rilievi architettonici completi sul cambio di angolo (54°27′ → 43°22′) e sui due sistemi di camere, ma nessuno studio acustico pubblicato che fissi una frequenza unica a 108 Hz.',
    findingEn:
      'Full architectural surveys document the 54°27′ → 43°22′ slope shift and twin chamber systems, but no published acoustic survey establishes a 108 Hz resonance.',
    appNoteIt:
      'Etichettato Simbolico (108 Hz). Il modello 3D e il riverbero seguono comunque i volumi e le pendenze reali.',
    appNoteEn:
      'Tagged Symbolic (108 Hz). Both the 3D cavity mask and room reverb still respect the double-slope geometry.',
  },
  'red-pyramid': {
    citation: 'Field Acoustic Recordings, Dahshur; Maragioglio & Rinaldi (1964)',
    url: 'https://scholar.google.com/scholar?q=Red+Pyramid+Dahshur+corbelled+chambers+acoustics',
    links: [
      {
        labelIt: 'Maragioglio & Rinaldi (1964) — Rilievi delle camere a mensola (Piramide Rossa)',
        labelEn: 'Maragioglio & Rinaldi (1964) — Corbelled chambers survey (Red Pyramid)',
        url: 'https://en.wikipedia.org/wiki/Red_Pyramid',
      },
      {
        labelIt: 'Test acustici sul campo nelle camere di Dahshur (Scholar)',
        labelEn: 'Dahshur Red Pyramid field acoustic recordings (Scholar)',
        url: 'https://scholar.google.com/scholar?q=Red+Pyramid+Dahshur+corbelled+chambers+acoustics',
      },
    ],
    titleIt: 'Riverbero e risonanze gravi nella Piramide Rossa di Dahshur',
    titleEn: 'Reverberation & Low-Frequency Behavior in the Red Pyramid',
    findingIt:
      'Test acustici informali nelle tre camere a soffitto a mensola (corbelled) riportano un riverbero molto lungo (~2.7 s) e risonanze vocali basse attorno a ~46–47 Hz; manca però uno studio peer-reviewed completo.',
    findingEn:
      'Informal acoustic field tests in the three corbelled limestone chambers reported ~2.7 s reverberation and bass vocal reinforcement near ~46–47 Hz (lacks a full peer-reviewed dataset).',
    appNoteIt:
      'Frequenza portata a 47 Hz (da test sul campo) con riverbero dedicato RT60 ~2.72 s nel Convolver audio.',
    appNoteEn:
      'Updated to 47 Hz (informal field test) with a dedicated ~2.72 s Convolver room response.',
  },
  'djoser-saqqara': {
    citation: 'Lauer (1936–1962) — Step Pyramid of Djoser Complex, Saqqara',
    url: 'https://scholar.google.com/scholar?q=Step+Pyramid+Djoser+Saqqara+subterranean+shafts',
    titleIt: 'Piramide a Gradoni di Djoser e Pozzo Centrale da 28 m',
    titleEn: 'Step Pyramid of Djoser & 28 m Granite Burial Shaft',
    findingIt:
      'Documentazione archeologica completa sui 6 gradoni e sul pozzo verticale sotterraneo di granito, ma nessuna misura acustica pubblicata sulla frequenza di 84 Hz.',
    findingEn:
      'Complete archaeological documentation of the 6 mastaba tiers and 28 m central shaft, with no published acoustic measurement confirming 84 Hz.',
    appNoteIt:
      '84 Hz è dichiarato apertamente simbolico; il solver FDTD propaga comunque le onde nei 6 gradoni e lungo il pozzo da 28 m.',
    appNoteEn:
      '84 Hz is openly marked Symbolic while the FDTD solver propagates waves across the 6 tiers and down the 28 m shaft.',
  },
  'gobekli-tepe': {
    citation: 'Paolo Debertolis, Heikki Savolainen & SB Research Group (2013–2017)',
    url: 'https://scholar.google.com/scholar?q=Archaeoacoustic+Analysis+Enclosure+D+Gobekli+Tepe+Debertolis',
    links: [
      {
        labelIt: 'Debertolis, Savolainen & SB Research Group — Analisi archeoacustica Recinto D (Göbekli Tepe)',
        labelEn: 'Debertolis, Savolainen & SB Research Group — Göbekli Tepe Enclosure D Archaeoacoustics',
        url: 'https://scholar.google.com/scholar?q=Archaeoacoustic+Analysis+Enclosure+D+Gobekli+Tepe+Debertolis',
      },
      {
        labelIt: 'DAI / Klaus Schmidt — Architettura e Pilastri a T di Göbekli Tepe',
        labelEn: 'DAI / Klaus Schmidt — Göbekli Tepe Enclosure D T-pillar architecture overview',
        url: 'https://en.wikipedia.org/wiki/G%C3%B6bekli_Tepe',
      },
    ],
    titleIt: 'Indagini archeoacustiche nel Recinto D di Göbekli Tepe',
    titleEn: 'Archaeoacoustic Surveys inside Göbekli Tepe Enclosure D',
    findingIt:
      'Rilievi sul campo attorno al Pilastro 18 hanno registrato picchi vibrazionali e risonanze acustiche di pietra tra ~65 e ~145 Hz, con risposta basale attorno a ~68–69 Hz (oltre ad armoniche a ~91 e ~138 Hz).',
    findingEn:
      'Field tests around central Pillar 18 documented stone acoustic modes between ~65 and ~145 Hz with a low-frequency peak around ~68–69 Hz (plus harmonics near ~91 and ~138 Hz).',
    appNoteIt:
      'Il modello FDTD posiziona esattamente i 12 pilastri a T perimetrali e i 2 monoliti centrali come ostacoli riflettenti.',
    appNoteEn:
      'FDTD places all 12 perimeter T-pillars and twin central monoliths as solid acoustic scatterers.',
  },
  newgrange: {
    citation: 'R. G. Jahn, P. Devereux & M. Ibison (1994/1996) — JASA / PEAR Princeton',
    url: 'https://doi.org/10.1121/1.414642',
    links: [
      {
        labelIt: 'Jahn, Devereux & Ibison (JASA 1996 · DOI: 10.1121/1.414642) — Risonanze acustiche in camere megalitiche',
        labelEn: 'Jahn, Devereux & Ibison (JASA 1996 · DOI: 10.1121/1.414642) — Acoustical resonances of ancient structures',
        url: 'https://doi.org/10.1121/1.414642',
      },
      {
        labelIt: 'Misure archeoacustiche nella camera cruciforme di Newgrange (Scholar)',
        labelEn: 'Newgrange passage tomb archaeoacoustic surveys (Scholar)',
        url: 'https://scholar.google.com/scholar?q=Newgrange+110+Hz+acoustic+resonance+Jahn+Devereux',
      },
    ],
    titleIt: 'Onda stazionaria a ~110 Hz nella camera di Newgrange',
    titleEn: 'Acoustic Standing-Wave Resonance (~110 Hz) at Newgrange',
    findingIt:
      'Misurazioni acustiche pubblicate sul Journal of the Acoustical Society of America hanno rilevato in diverse tombe megalitiche (tra cui Newgrange) una chiara risonanza stazionaria tra ~110 e 120 Hz.',
    findingEn:
      'Peer-reviewed JASA measurements across Neolithic passage cairns documented pronounced standing-wave resonance peaking near ~110 Hz along the stone passage and cruciform chamber.',
    appNoteIt:
      'Simulazione accoppiata al corridoio d’ingresso e camera cruciforme, con slap-echo da ~55 ms nel riverbero audio.',
    appNoteEn:
      'Models the 19 m entrance passage + cruciform chamber cavity, with ~55 ms passage reflections in Web Audio.',
  },
  hypogeum: {
    citation: 'P. Devereux, R. Jahn, I. Watson — Ħal Saflieni Oracle Chamber Tests',
    url: 'https://doi.org/10.15640/jaa.v3n1a4',
    links: [
      {
        labelIt: 'Debertolis et al. (DOI: 10.15640/jaa.v3n1a4) — Analisi archeoacustica Ħal Saflieni (70 Hz & 110–114 Hz)',
        labelEn: 'Debertolis et al. (DOI: 10.15640/jaa.v3n1a4) — Archaeoacoustic analysis of Ħal Saflieni Hypogeum',
        url: 'https://doi.org/10.15640/jaa.v3n1a4',
      },
      {
        labelIt: 'Devereux, Jahn & Watson — Test originali Camera dell’Oracolo (Ħal Saflieni)',
        labelEn: 'Devereux, Jahn & Watson — Original Ħal Saflieni Oracle Chamber acoustic tests',
        url: 'https://scholar.google.com/scholar?q=Hal+Saflieni+Hypogeum+Oracle+Room+acoustics+110+Hz+70+Hz',
      },
    ],
    titleIt: 'Doppia risonanza (70 Hz e 110–114 Hz) nell’Ipogeo di Malta',
    titleEn: 'Double Acoustic Resonance (70 Hz & 110–114 Hz) at Ħal Saflieni',
    findingIt:
      'Analisi acustiche nella "Camera dell’Oracolo" sotterranea in calcare corallino hanno misurato due forti picchi risonanti attorno a ~70 Hz e ~110–114 Hz con code d’eco fino a diversi secondi.',
    findingEn:
      'Acoustic testing inside the subterranean limestone Oracle Room identified strong double resonances at ~70 Hz and ~110–114 Hz with sustained low-frequency decay.',
    appNoteIt:
      'Frequenza fedele (114 Hz) su geometria dedicata alle tre camere ovoidali ipogee (Sala Principale, Camera dell’Oracolo con nicchia curva e Sancta Sanctorum) accoppiata a FDTD e riverbero calcareo.',
    appNoteEn:
      'Accurate 114 Hz frequency mapped inside dedicated subterranean chambers (Main Hall, vaulted Oracle Room with curved niche resonator, and Holy of Holies) coupled to 3D FDTD & limestone reverb.',
  },
  'hypogeum-low': {
    citation: 'Ħal Saflieni Archaeoacoustics Surveys — Low Sub Peak (~70 Hz)',
    url: 'https://doi.org/10.15640/jaa.v3n1a4',
    titleIt: 'Picco sub-grave (~70 Hz) nell’Ipogeo di Ħal Saflieni',
    titleEn: 'Low Sub-Bass Peak (~70 Hz) inside Ħal Saflieni Hypogeum',
    findingIt:
      'Secondo picco modale grave misurato attorno a ~70 Hz in risposta al canto maschile profondo e alle percussioni nella Camera dell’Oracolo.',
    findingEn:
      'Secondary grave acoustic resonance peak measured near ~70 Hz when excited by low male vocalizations or frame drums.',
    appNoteIt:
      'Frequenza fedele (70 Hz) dentro le stesse camere rupestri dell’Ipogeo con calcolo d’onda stazionaria FDTD dedicata.',
    appNoteEn:
      'Accurate 70 Hz measured peak simulated inside the dedicated Hypogeum chambers with 3D FDTD cavity reflection.',
  },
  stonehenge: {
    citation: 'Prof. Trevor Cox, University of Salford (2020) — Applied Acoustics',
    url: 'https://doi.org/10.1016/j.jas.2020.105218',
    titleIt: 'Modello acustico 1:12 al laser di Stonehenge',
    titleEn: '1:12 Laser-Scanned Scale Acoustic Model of Stonehenge',
    findingIt:
      'Misurazioni in camera semi-anecoica su modello fedele (157 pietre): Stonehenge NON ha una singola frequenza magica (110 Hz era errato), ma produce riverbero diffuso (RT60 ~0.6–0.8 s) e +4 dB di amplificazione vocale dentro il cerchio.',
    findingEn:
      'Semi-anechoic scale testing of the full 157-stone circle showed Stonehenge has NO single magic resonance pitch (110 Hz was inaccurate), instead producing broadband vocal amplification (+4 dB) and ~0.6–0.8 s reverberation.',
    appNoteIt:
      'Aggiornato a 125 Hz (voce bassa maschile di test) con riflessioni diffuse sui monoliti e riverbero Convolver ~0.68 s.',
    appNoteEn:
      'Corrected to 125 Hz (test speech pitch) with open-air sarsen scattering and a ~0.68 s Convolver profile.',
  },
  'chichen-itza': {
    citation: 'David Lubman (JASA 1998); Nico F. Declercq et al. (JASA 2004)',
    url: 'https://doi.org/10.1121/1.1764833',
    links: [
      {
        labelIt: 'David Lubman (JASA 1998 · DOI: 10.1121/1.424061) — Studio eco chirp a Chichén Itzá',
        labelEn: 'David Lubman (JASA 1998 · DOI: 10.1121/1.424061) — Chichén Itzá chirped echo study',
        url: 'https://doi.org/10.1121/1.424061',
      },
      {
        labelIt: 'Nico F. Declercq et al. (JASA 2004 · DOI: 10.1121/1.1764833) — Diffrazione di Bragg sui 91 gradini',
        labelEn: 'Nico F. Declercq et al. (JASA 2004 · DOI: 10.1121/1.1764833) — 91-step Bragg diffraction model',
        url: 'https://doi.org/10.1121/1.1764833',
      },
    ],
    titleIt: 'Diffrazione di Bragg e chirp acustico sui gradini di Kukulcán',
    titleEn: 'Bragg Diffraction Chirp Echo on El Castillo Staircase',
    findingIt:
      'Un battito di mani davanti ai 91 gradini in calcare subisce diffrazione di Bragg e ritorna come un fischio discendente (~1800 Hz → ~800 Hz) simile al verso del quetzal.',
    findingEn:
      'A handclap at the base undergoes periodic Bragg diffraction across the 91 limestone risers, returning a downward-gliding chirp from ~1800 Hz to ~800 Hz.',
    appNoteIt:
      'Portato a 960 Hz (banda del chirp reale) e dotato nel Convolver audio di 91 micro-riflessioni scalate per simulare davvero il chirp.',
    appNoteEn:
      'Updated to 960 Hz (mid-chirp band) with 91 stepped taps in the audio Convolver so short notes trigger the real staircase chirp.',
  },
  pantheon: {
    citation: 'Architectural Acoustics Surveys — Pantheon Rotunda, Rome',
    url: 'https://doi.org/10.3390/rel13010075',
    titleIt: 'Riverbero monumentale (RT60 3–5+ s) nella Rotonda del Pantheon',
    titleEn: 'Monumental Reverberation (RT60 3–5+ s) inside Rome’s Pantheon',
    findingIt:
      'La cupola emisferica in calcestruzzo cassettonato e marmo da 43.3 m genera un tempo di riverbero molto lungo (3–5+ secondi a seconda dell’affollamento) e forte focalizzazione sotto l’oculo.',
    findingEn:
      'The 43.3 m hemispherical concrete and marble rotunda yields a 3–5+ second reverberation time and curved-wall sound focusing.',
    appNoteIt:
      'Il solver FDTD lascia aperto l’oculo zenitale per la dispersione d’aria e il Convolver audio applica una coda da 4.2 secondi.',
    appNoteEn:
      'FDTD solver leaves the zenith oculus open to sky damping while the Convolver applies a 4.2 s marble/concrete decay.',
  },
  dmt: {
    citation: 'FTIR / Indole Vibrational Spectroscopy — Band 743 cm⁻¹',
    url: 'https://pubchem.ncbi.nlm.nih.gov/#query=N%2CN-Dimethyltryptamine',
    titleIt: 'Spettroscopia Infrarossa (IR) — N,N-Dimetiltriptamina',
    titleEn: 'Infrared Spectroscopy (FTIR) — N,N-Dimethyltryptamine',
    findingIt:
      'Le molecole vibrano nell’Infrarosso/Terahertz (10¹³ Hz), NON nell’udibile. Il piegamento C–H dell’anello indolico misurato a ~743 cm⁻¹ corrisponde a 2.227 × 10¹³ Hz; diviso per 2³⁶ ottave dà 324.14 Hz.',
    findingEn:
      'Chemical bonds vibrate in the Infrared/Terahertz band (10¹³ Hz), NOT audible sound. Measured ~743 cm⁻¹ indole C–H out-of-plane bending equals 2.227 × 10¹³ Hz; octave-folded ÷ 2³⁶ gives 324.14 Hz.',
    appNoteIt:
      'Frequenza derivata esattamente dallo spettro IR misurato (÷ 2³⁶), usata come riferimento sonoro/visivo.',
    appNoteEn:
      'Frequency mathematically octave-folded (÷ 2³⁶) directly from measured laboratory IR spectroscopy.',
  },
  lsd: {
    citation: 'MDPI / Forensic FTIR Spectroscopy — Amide I C=O Band ~1650 cm⁻¹',
    url: 'https://pubchem.ncbi.nlm.nih.gov/#query=Lysergic%20acid%20diethylamide',
    titleIt: 'Spettroscopia IR — Dietilammide dell’Acido Lisergico',
    titleEn: 'IR Spectroscopy — Lysergic Acid Diethylamide',
    findingIt:
      'Picco molto intenso di stiramento C=O ammidico a ~1650 cm⁻¹ (= 4.947 × 10¹³ Hz); scalato per 37 ottave (÷ 2³⁷) nell’udibile diventa 359.91 Hz.',
    findingEn:
      'Strong measured amide C=O carbonyl stretching band at ~1650 cm⁻¹ (= 4.947 × 10¹³ Hz); folded 37 octaves into audible range yields 359.91 Hz.',
    appNoteIt:
      'Derivazione ottavale esatta da spettro IR reale (non una frequenza udibile emessa dalla molecola).',
    appNoteEn:
      'Exact mathematical octave fold (÷ 2³⁷) from measured IR carbonyl vibration.',
  },
  psilocybin: {
    citation: 'FTIR Phosphate Ester Reference Spectra — Band ~1060 cm⁻¹',
    url: 'https://pubchem.ncbi.nlm.nih.gov/#query=Psilocybin',
    titleIt: 'Spettroscopia IR — Psilocibina (Estere Fosfato)',
    titleEn: 'IR Spectroscopy — Psilocybin Phosphate Ester Stretch',
    findingIt:
      'Regione IR più intensa attorno a ~1040–1080 cm⁻¹ (centro 1060 cm⁻¹) dovuta allo stiramento P–O / P–O–C del gruppo fosfato; divisa per 2³⁶ equivale a 462.43 Hz.',
    findingEn:
      'Dominant phosphate P–O / P–O–C stretching band centered near ~1060 cm⁻¹; octave-folded ÷ 2³⁶ yields 462.43 Hz.',
    appNoteIt:
      'Derivata direttamente dal picco fosfato IR reale diviso 36 ottave.',
    appNoteEn:
      'Derived directly from measured P–O IR peak octave-folded by 36 octaves.',
  },
  mescaline: {
    citation: 'IR Trimethoxyphenethylamine Spectra — Band ~1180 cm⁻¹',
    url: 'https://pubchem.ncbi.nlm.nih.gov/#query=Mescaline',
    titleIt: 'Spettroscopia IR — Mescalina (Legami Eterei C–O–C)',
    titleEn: 'IR Spectroscopy — Mescaline Trimethoxy C–O–C Stretch',
    findingIt:
      'Forte banda caratteristica dei tre gruppi metossile C–O–C tra 1120 e 1240 cm⁻¹ (centro 1180 cm⁻¹); divisa per 2³⁶ ottave dà 514.78 Hz.',
    findingEn:
      'Characteristic strong trimethoxy C–O–C ether stretching envelope centered near ~1180 cm⁻¹; divided by 2³⁶ equals 514.78 Hz.',
    appNoteIt:
      'Trasposizione ottavale matematica da spettroscopia infrarossa di laboratorio.',
    appNoteEn:
      'Mathematical octave transposition from measured mid-IR ether band.',
  },
  ketamine: {
    citation: 'NIH / Forensic FTIR Reference Spectra — Cyclohexanone ~1730 cm⁻¹',
    url: 'https://pubchem.ncbi.nlm.nih.gov/#query=Ketamine',
    titleIt: 'Spettroscopia IR — Ketamina (Carbonile Cicloesanone)',
    titleEn: 'IR Spectroscopy — Ketamine Cyclohexanone C=O Band',
    findingIt:
      'Vibrazione netta C=O del chetone ciclico misurata tra 1720 e 1745 cm⁻¹ (1730 cm⁻¹); divisa per 2³⁷ ottave dà 377.36 Hz.',
    findingEn:
      'Sharp cyclohexanone C=O stretching mode measured around 1730 cm⁻¹; divided by 2³⁷ octaves gives 377.36 Hz.',
    appNoteIt:
      'Trasposizione ottavale da picco IR reale (÷ 2³⁷).',
    appNoteEn:
      'Octave-folded directly from measured 1730 cm⁻¹ IR stretch (÷ 2³⁷).',
  },
  anandamide: {
    citation: 'Lipid / Endocannabinoid FTIR Spectroscopy — Band ~2925 cm⁻¹',
    url: 'https://pubchem.ncbi.nlm.nih.gov/#query=Anandamide',
    titleIt: 'Spettroscopia FTIR — Anandamide (Catena Lipidica CH₂)',
    titleEn: 'FTIR Spectroscopy — Anandamide Aliphatic CH₂ Stretch',
    findingIt:
      'Le bande più forti dell’anandamide sono gli stiramenti alifatici C–H della lunga catena arachidonilica a ~2925 cm⁻¹; divise per 2³⁸ ottave danno 319.01 Hz.',
    findingEn:
      'Strongest FTIR absorption arises from asymmetric aliphatic CH₂ stretching along the arachidonyl tail at ~2925 cm⁻¹; folded by 2³⁸ gives 319.01 Hz.',
    appNoteIt:
      'Derivata matematicamente dal picco FTIR misurato (÷ 2³⁸).',
    appNoteEn:
      'Mathematically octave-folded (÷ 2³⁸) from the measured 2925 cm⁻¹ FTIR peak.',
  },
  serotonin: {
    citation: 'Raman / SERS Indole Neurotransmitter Spectra — ~1235 cm⁻¹',
    url: 'https://pubchem.ncbi.nlm.nih.gov/#query=Serotonin',
    titleIt: 'Spettroscopia Raman — Serotonina (5-HT Indolo)',
    titleEn: 'Raman Spectroscopy — Serotonin Indole Ring Mode',
    findingIt:
      'Uno dei picchi Raman caratteristici più netti dell’anello indolico C–N della serotonina cade a ~1235 cm⁻¹; diviso per 2³⁷ ottave diventa 269.39 Hz.',
    findingEn:
      'Prominent measured Raman C–N / indole ring stretching peak at ~1235 cm⁻¹; folded by 2³⁷ octaves gives 269.39 Hz.',
    appNoteIt:
      'Scalata matematicamente dallo spettro Raman reale.',
    appNoteEn:
      'Octave-folded from measured laboratory Raman spectrum.',
  },
  dopamine: {
    citation: 'NIH / PubMed Raman Spectroscopy of Catecholamines — ~1274 cm⁻¹',
    url: 'https://pubchem.ncbi.nlm.nih.gov/#query=Dopamine',
    titleIt: 'Spettroscopia Raman — Dopamina (Legame Fenolico C–O)',
    titleEn: 'Raman Spectroscopy — Dopamine Phenolic C–O Stretch',
    findingIt:
      'La spettroscopia Raman della dopamina mostra un forte picco caratteristico fenolico C–O attorno a ~1267–1274 cm⁻¹; diviso per 2³⁷ dà 277.89 Hz.',
    findingEn:
      'Normal & SERS Raman studies measure a strong phenolic C–O catechol band at ~1274 cm⁻¹; folded ÷ 2³⁷ equals 277.89 Hz.',
    appNoteIt:
      'Trasposizione ottavale esatta da picco Raman misurato.',
    appNoteEn:
      'Exact octave fold from measured catechol Raman peak.',
  },
  melatonin: {
    citation: 'Methoxy-Indole Raman Reference Spectra — ~1380 cm⁻¹',
    url: 'https://pubchem.ncbi.nlm.nih.gov/#query=Melatonin',
    titleIt: 'Spettroscopia Raman — Melatonina (Anello Metossi-Indolico)',
    titleEn: 'Raman Spectroscopy — Melatonin Methoxy-Indole Band',
    findingIt:
      'Le bande Raman prominenti dell’anello metossi-indolico si concentrano attorno a ~1380 cm⁻¹; scalate di 37 ottave corrispondono a 301.02 Hz.',
    findingEn:
      'Prominent methoxy-indole ring stretching modes appear near ~1380 cm⁻¹; octave-folded ÷ 2³⁷ gives 301.02 Hz.',
    appNoteIt:
      'Derivazione ottavale da banda spettroscopica reale.',
    appNoteEn:
      'Octave-folded from measured Raman indole vibration.',
  },
  caffeine: {
    citation: 'MDPI Raman Studies of Purine Alkaloids — ~556 cm⁻¹',
    url: 'https://pubchem.ncbi.nlm.nih.gov/#query=Caffeine',
    titleIt: 'Spettroscopia Raman — Caffeina (Respirazione Anello Purinico)',
    titleEn: 'Raman Spectroscopy — Caffeine Purine Ring Breathing',
    findingIt:
      'Il modo diagnostico più riconoscibile in spettroscopia Raman della caffeina (deformazione O=C–N / anello pirimidinico) cade a ~556 cm⁻¹; diviso per 2³⁵ dà 485.12 Hz.',
    findingEn:
      'Classic diagnostic Raman ring-breathing / O=C–N deformation band at ~556 cm⁻¹; folded 35 octaves gives 485.12 Hz.',
    appNoteIt:
      'Scalata matematicamente dal picco diagnostico reale a 556 cm⁻¹.',
    appNoteEn:
      'Mathematically octave-folded from the 556 cm⁻¹ Raman marker peak.',
  },
  adrenaline: {
    citation: 'Catecholamine Raman Spectroscopy — Band ~1480 cm⁻¹',
    url: 'https://pubchem.ncbi.nlm.nih.gov/#query=Epinephrine',
    titleIt: 'Spettroscopia Raman — Adrenalina (Anello Catecolico C=C)',
    titleEn: 'Raman Spectroscopy — Epinephrine Catechol C=C Stretch',
    findingIt:
      'Forte banda aromatica C=C e deformazione CH₂ dell’adrenalina tra 1450 e 1500 cm⁻¹ (~1480 cm⁻¹); divisa per 2³⁷ ottave equivale a 322.83 Hz.',
    findingEn:
      'Strong aromatic catechol C=C stretching band near ~1480 cm⁻¹; divided by 2³⁷ octaves gives 322.83 Hz.',
    appNoteIt:
      'Trasposizione ottavale da spettro Raman di laboratorio.',
    appNoteEn:
      'Octave transposition from measured catechol Raman spectrum.',
  },
  gaba: {
    citation: 'Amino Acid Raman Spectroscopy — CH₂ Scissoring ~1450 cm⁻¹',
    url: 'https://pubchem.ncbi.nlm.nih.gov/#query=Gamma-Aminobutyric%20acid',
    titleIt: 'Spettroscopia Raman — GABA (Deformazione CH₂)',
    titleEn: 'Raman Spectroscopy — GABA Aliphatic CH₂ Scissoring',
    findingIt:
      'Privo di anello aromatico, il GABA presenta bande Raman caratteristiche di piegamento CH₂ attorno a ~1440–1460 cm⁻¹ (1450 cm⁻¹); divise per 2³⁷ danno 316.29 Hz.',
    findingEn:
      'Aliphatic GABA displays strong CH₂ scissoring vibrations around ~1450 cm⁻¹; octave-folded ÷ 2³⁷ yields 316.29 Hz.',
    appNoteIt:
      'Scalata matematicamente dal picco Raman misurato.',
    appNoteEn:
      'Mathematically folded from measured 1450 cm⁻¹ Raman band.',
  },
  schumann: {
    citation: 'W. O. Schumann (1952); Balser & Wagner (1960, Nature)',
    url: 'https://doi.org/10.1038/188638a0',
    links: [
      {
        labelIt: 'Balser & Wagner (Nature 1960 · DOI: 10.1038/188638a0) — Misure cavità Terra–Ionosfera',
        labelEn: 'Balser & Wagner (Nature 1960 · DOI: 10.1038/188638a0) — Earth–Ionosphere cavity measurements',
        url: 'https://doi.org/10.1038/188638a0',
      },
      {
        labelIt: 'W. O. Schumann (1952) — Origine teorica risonanza 7.83 Hz',
        labelEn: 'W. O. Schumann (1952) — Cavity resonance theory & overview',
        url: 'https://en.wikipedia.org/wiki/Schumann_resonances',
      },
    ],
    titleIt: 'Risonanza elettromagnetica della cavità Terra–Ionosfera (~7.83 Hz)',
    titleEn: 'Earth–Ionosphere Electromagnetic Cavity Resonance (~7.83 Hz)',
    findingIt:
      'Onda elettromagnetica stazionaria ELF misurata costantemente attorno alla Terra tra superficie e ionosfera (modo fondamentale ~7.83 Hz). Non è un’onda sonora acustica in aria.',
    findingEn:
      'Global ELF electromagnetic standing wave measured in the Earth–ionosphere waveguide (fundamental ~7.83 Hz). Note: EM field, not acoustic pressure.',
    appNoteIt:
      'Usa 7.83 Hz per guidare oscillazioni visive lente su sfera 3D.',
    appNoteEn:
      'Uses 7.83 Hz to drive slow low-frequency standing-wave geometry.',
  },
  'earth-day': {
    citation: 'Hans Cousto — The Cosmic Octave (Transposizione matematica 24h)',
    url: 'https://scholar.google.com/scholar?q=Hans+Cousto+Earth+rotation+octave+194.18+Hz',
    titleIt: 'Periodo solare di rotazione terrestre (24h × 2²⁴)',
    titleEn: '24-Hour Earth Rotation Period Transposed 24 Octaves',
    findingIt:
      'Calcolo astronomico-matematico: 1 ciclo / 86.400 s moltiplicato per 2²⁴ produce 194.18 Hz. È una trasposizione aritmetica per ottave, non un suono prodotto nello spazio.',
    findingEn:
      'Astronomical-mathematical scaling: (1 / 86,400 s) × 2²⁴ = 194.18 Hz. Pure octave arithmetic, not a physical acoustic emission.',
    appNoteIt:
      'Chiaramente classificato come Mappatura Simbolica.',
    appNoteEn:
      'Transparently classified as Symbolic Mapping.',
  },
  'earth-year': {
    citation: 'Hans Cousto — Year Orbit 365.242d × 2³² (136.10 Hz)',
    url: 'https://scholar.google.com/scholar?q=Hans+Cousto+Earth+year+136.10+Hz+Om',
    titleIt: 'Periodo orbitale terrestre attorno al Sole scalato di 32 ottave',
    titleEn: 'Earth Orbital Year Transposed 32 Octaves (136.10 Hz)',
    findingIt:
      'Periodo dell’anno tropico trasposto aritmeticamente per 32 raddoppi d’ottava fino a 136.10 Hz (vicino a Do♯3). Non è un suono fisico rilevato.',
    findingEn:
      'Tropical year period doubled mathematically 32 octaves to 136.10 Hz (~C♯3). Mathematical octave analogy rather than physical sound.',
    appNoteIt:
      'Classificato come Mappatura Simbolica.',
    appNoteEn:
      'Classified as Symbolic Mapping.',
  },
  'cats-purr': {
    citation: 'Elizabeth von Muggenthaler (2001/2006) — Fauna Communications Bioacoustics',
    url: 'https://scholar.google.com/scholar?q=domestic+cat+purr+frequency+25+50+Hz',
    titleIt: 'Bioacustica delle fusa feline (25–50 Hz)',
    titleEn: 'Feline Purr Bioacoustics (25–50 Hz Fundamental)',
    findingIt:
      'Registrazioni bioacustiche dirette hanno misurato la frequenza fondamentale delle fusa del gatto domestico tra ~25 e ~50 Hz durante inspirazione ed espirazione.',
    findingEn:
      'Direct bioacoustic measurements confirm domestic cat purr fundamentals consistently sit between ~25 and ~50 Hz.',
    appNoteIt:
      'Frequenza fisica reale (25 Hz) resa nella sfera 3D.',
    appNoteEn:
      'Real measured bioacoustic frequency (25 Hz).',
  },
  'solfeggio-396': {
    citation: 'Guido d’Arezzo (Ut queant laxis) & Scala Solfeggio moderna',
    url: 'https://en.wikipedia.org/wiki/Ut_queant_laxis',
    links: [
      {
        labelIt: 'Inno gregoriano Ut queant laxis — Origine storica delle sillabe di solmisazione',
        labelEn: 'Ut queant laxis (Guido of Arezzo) — Historical origin of solmization syllables',
        url: 'https://en.wikipedia.org/wiki/Ut_queant_laxis',
      },
      {
        labelIt: 'Solfège / Solmisazione — Sistema musicale storico (Wikipedia)',
        labelEn: 'Solfège — Musical solmization reference (Wikipedia)',
        url: 'https://en.wikipedia.org/wiki/Solf%C3%A8ge',
      },
    ],
    titleIt: 'Tradizione moderna della Scala Solfeggio (396 Hz)',
    titleEn: 'Modern Solfeggio Scale Tradition (396 Hz)',
    findingIt:
      'Frequenza derivata da riduzioni numerologiche moderne sulle sillabe dell’inno Ut queant laxis di Guido d’Arezzo, senza studi clinici che attribuiscano proprietà biologiche uniche a esattamente 396 Hz.',
    findingEn:
      'Modern numerological frequency mapping inspired by Guido of Arezzo’s Ut queant laxis syllables; no clinical study demonstrates unique biological efficacy tied strictly to 396 Hz.',
    appNoteIt:
      'Classificata apertamente come Mappatura Simbolica, resa sulla Piastra di Chladni circolare.',
    appNoteEn:
      'Openly labeled Symbolic Mapping and displayed on the circular Bessel plate.',
  },
  'solfeggio-528': {
    citation: 'Akimoto et al. (2018) & Tradizione Solfeggio a 528 Hz',
    url: 'https://www.scirp.org/journal/paperinformation?paperid=87146',
    links: [
      {
        labelIt: 'Akimoto et al. (2018 · Health) — Studio pilota su musica a 528 Hz, cortisolo e SN autonomo',
        labelEn: 'Akimoto et al. (2018 · Health) — Pilot study on 528 Hz music, cortisol & autonomic response',
        url: 'https://www.scirp.org/journal/paperinformation?paperid=87146',
      },
      {
        labelIt: 'PubMed Controlled Trial (PMID: 38187834) — Canto a 528 Hz & HRV parasimpatica',
        labelEn: 'PubMed Controlled Trial (PMID: 38187834) — 528 Hz chanting & parasympathetic HRV',
        url: 'https://pubmed.ncbi.nlm.nih.gov/38187834/',
      },
    ],
    titleIt: 'Musica & Canto a 528 Hz su Stress, Cortisolo & Piastra di Chladni',
    titleEn: '528 Hz Tuning Studies & Standing Nodal Geometry',
    findingIt:
      'Studi esplorativi piccoli (Akimoto 2018, n=9; PMID: 38187834) riportano riduzione soggettiva di tensione/cortisolo dopo ascolto a 528 Hz rispetto al controllo 440 Hz, pur restando ricerche preliminari con campioni ridotti.',
    findingEn:
      'Small exploratory trials (Akimoto 2018, n=9; PMID: 38187834) report lower tension/cortisol and higher HRV comfort after 528 Hz exposure compared to 440 Hz controls, though sample sizes remain preliminary.',
    appNoteIt:
      'Classificata Mappatura Simbolica / esplorativa con resa nodale reale a 528 Hz.',
    appNoteEn:
      'Classified as exploratory/symbolic mapping rendered at exact 528 Hz.',
  },
  'verdi-a': {
    citation: 'Decreto Ministeriale Italiano (1884) & ISO 16 (1955 / 1975)',
    url: 'https://en.wikipedia.org/wiki/Concert_pitch',
    links: [
      {
        labelIt: 'Storia dello standard Concert Pitch (432 Hz Verdi vs ISO 16 440 Hz)',
        labelEn: 'Concert Pitch Standard History (1884 Verdi 432 Hz vs ISO 16 440 Hz)',
        url: 'https://en.wikipedia.org/wiki/Concert_pitch',
      },
      {
        labelIt: 'ISO 16:1975 — Standard internazionale di accordatura 440 Hz (Acoustics)',
        labelEn: 'ISO 16:1975 — International Standard tuning frequency (A = 440 Hz)',
        url: 'https://www.iso.org/standard/3601.html',
      },
    ],
    titleIt: 'Diapason storico di Giuseppe Verdi (La4 = 432 Hz) vs ISO 440 Hz',
    titleEn: 'Verdi Tuning Standard (A4 = 432 Hz) vs ISO 16 (440 Hz)',
    findingIt:
      'Nel 1884 Verdi propose l’adozione istituzionale del La a 432 Hz in Italia per comodità vocale rispetto a intonazioni orchestrali cresciute oltre 445 Hz; l’ISO fissò poi 440 Hz.',
    findingEn:
      'In 1884 Verdi advocated 432 Hz in Italy primarily to lower vocal strain compared to rising 445+ Hz orchestra pitches; ISO 16 later standardized 440 Hz.',
    appNoteIt:
      'Puoi confrontare dal vivo sintetizzatore, scale ed etichette note a 440 Hz vs 432 Hz dal pulsante in alto a destra (i file MP3 restano a intonazione nativa).',
    appNoteEn:
      'Compare the synth, keyboard scales, and note readouts live at 440 Hz vs 432 Hz from the top bar (uploaded MP3s keep native pitch).',
  },
  'mains-hum': {
    citation: 'EN 50160 / Standard Rete Elettrica Europea 50 Hz',
    url: 'https://en.wikipedia.org/wiki/Mains_hum',
    titleIt: 'Ronzio della rete elettrica in corrente alternata (50 Hz)',
    titleEn: 'European Alternating-Current Mains Hum (50 Hz)',
    findingIt:
      'Frequenza fisica reale della rete elettrica europea (e armonica a 100 Hz per magnetostrizione nei trasformatori).',
    findingEn:
      'Real physical AC mains grid fundamental in Europe (often accompanied by 100 Hz transformer magnetostriction hum).',
    appNoteIt:
      'Frequenza fisica reale (50 Hz).',
    appNoteEn:
      'Real measured physical grid frequency (50 Hz).',
  },
  'delta-wave': {
    citation: 'Hans Berger (1929); AASM Sleep Scoring EEG Standards (0.5–4 Hz)',
    url: 'https://en.wikipedia.org/wiki/Neural_oscillation',
    titleIt: 'Banda elettroencefalografica Delta (0.5–4 Hz)',
    titleEn: 'Human EEG Delta Rhythm Band (0.5–4 Hz)',
    findingIt:
      'Oscillazione neurale sincrona misurata tramite EEG durante il sonno profondo ad onde lente. Non è udibile direttamente: in audio si usa modulazione o battimento binaurale.',
    findingEn:
      'Measured macroscopic EEG cortical rhythm during deep slow-wave sleep. Inaudible directly as pressure waves; represented visually here at 2.5 Hz.',
    appNoteIt:
      'Frequenza EEG reale usata come tempo visivo lento.',
    appNoteEn:
      'Real EEG band frequency rendered visually.',
  },
  'theta-wave': {
    citation: 'Neuroscience EEG Standards — Theta Rhythm (4–8 Hz)',
    url: 'https://en.wikipedia.org/wiki/Neural_oscillation',
    titleIt: 'Banda elettroencefalografica Theta (4–8 Hz)',
    titleEn: 'Human EEG Theta Rhythm Band (4–8 Hz)',
    findingIt:
      'Ritmo neurale EEG tipico di sonno REM, rilassamento profondo e attenzione meditativa interna.',
    findingEn:
      'Measured EEG oscillatory band associated with REM sleep, quiet reverie, and meditative absorption.',
    appNoteIt:
      'Frequenza EEG reale (6.0 Hz).',
    appNoteEn:
      'Real EEG rhythm frequency (6.0 Hz).',
  },
  'alpha-wave': {
    citation: 'Hans Berger (1929) — Berger Alpha Rhythm (8–12 Hz)',
    url: 'https://en.wikipedia.org/wiki/Neural_oscillation',
    titleIt: 'Ritmo elettroencefalografico Alpha (~10 Hz)',
    titleEn: 'Berger Alpha EEG Rhythm (8–12 Hz)',
    findingIt:
      'La prima onda cerebrale umana scoperta (Berger, 1929), dominante nella veglia calma ad occhi chiusi.',
    findingEn:
      'First discovered human EEG rhythm (Berger, 1929), prominent during relaxed eyes-closed wakefulness.',
    appNoteIt:
      'Frequenza EEG reale (10.0 Hz).',
    appNoteEn:
      'Real EEG rhythm frequency (10.0 Hz).',
  },
  'beta-wave': {
    citation: 'Neuroscience EEG Standards — Beta Rhythm (13–30 Hz)',
    url: 'https://en.wikipedia.org/wiki/Neural_oscillation',
    titleIt: 'Banda elettroencefalografica Beta (13–30 Hz)',
    titleEn: 'Human EEG Beta Rhythm Band (13–30 Hz)',
    findingIt:
      'Attività EEG desincronizzata a frequenza più alta tipica della veglia vigile, task motori e pensiero analitico.',
    findingEn:
      'Measured cortical EEG band characteristic of active waking cognition and motor concentration.',
    appNoteIt:
      'Frequenza EEG reale (18.0 Hz).',
    appNoteEn:
      'Real EEG rhythm frequency (18.0 Hz).',
  },
  'gamma-wave': {
    citation: 'Iaccarino, Tsai et al. (Nature 2016); MIT GENUS 40 Hz Research',
    url: 'https://doi.org/10.1038/nature20587',
    links: [
      {
        labelIt: 'Iaccarino, Tsai et al. (Nature 2016 · DOI: 10.1038/nature20587) — Stimolazione 40 Hz & microglia',
        labelEn: 'Iaccarino, Tsai et al. (Nature 2016 · DOI: 10.1038/nature20587) — 40 Hz gamma entrainment & microglia',
        url: 'https://doi.org/10.1038/nature20587',
      },
      {
        labelIt: 'Oscillazioni neurali EEG (bande Delta–Gamma)',
        labelEn: 'Human EEG neural oscillation bands (Delta–Gamma overview)',
        url: 'https://en.wikipedia.org/wiki/Neural_oscillation',
      },
    ],
    titleIt: 'Sincronia neurale Gamma (40 Hz)',
    titleEn: '40 Hz Gamma Neural Oscillations',
    findingIt:
      'Oscillazioni EEG veloci (>30 Hz, picco canonico 40 Hz) studiate per sincronizzazione percettiva, memoria di lavoro e protocolli sensoriali sperimentali.',
    findingEn:
      'Fast cortical synchronization rhythm (>30 Hz, canonical 40 Hz) studied for perceptual binding and sensory entrainment.',
    appNoteIt:
      'Frequenza EEG reale (40.0 Hz) udibile anche come nota grave Mi1 (~41 Hz).',
    appNoteEn:
      'Real EEG oscillation frequency (40.0 Hz), near the lowest audible bass pitch.',
  },
  'chavin-huantar': {
    citation: 'Dr. Miriam Kolar & John Rick — Stanford CCRMA Chavín Acoustic Project (2010–2017)',
    url: 'https://ccrma.stanford.edu/groups/chavin/',
    links: [
      {
        labelIt: 'Stanford CCRMA — Progetto acustico sotterraneo Chavín de Huántar',
        labelEn: 'Stanford CCRMA — Chavín de Huántar Subterranean Acoustics Project',
        url: 'https://ccrma.stanford.edu/groups/chavin/',
      },
      {
        labelIt: 'Miriam A. Kolar (Stanford PURL) — Psicoacustica archeologica e pututu',
        labelEn: 'Miriam A. Kolar (Stanford PURL) — Archaeological Psychoacoustics & Pututu Shells',
        url: 'https://purl.stanford.edu/yn767xd4431',
      },
    ],
    titleIt: 'Risonanza di labirinto (272–340 Hz, +10–20 dB) a Chavín de Huántar',
    titleEn: 'Pututu Shell Resonance (272–340 Hz, +10–20 dB) inside Chavín Labyrinth',
    findingIt:
      'Analisi acustiche nelle gallerie sotterranee della Galleria del Lanzón e dei condotti in pietra hanno dimostrato un’amplificazione selettiva di +10–20 dB esattamente sulle frequenze delle trombe di conchiglia pututu (272–340 Hz).',
    findingEn:
      'In-situ impulse response surveys inside the subterranean Lanzón Gallery and stone ventilation ducts proved +10–20 dB acoustic gain precisely matching ancient Strombus galeatus shell trumpets (272–340 Hz).',
    appNoteIt:
      'Modella i corridoi sotterranei incrociati, la Galleria del Lanzón, i condotti laterali e la Piazza Circolare a 300 Hz con solver FDTD dedicato.',
    appNoteEn:
      'Simulates the subterranean cross galleries, Lanzón chamber, acoustic ducts, and Circular Plaza at 300 Hz with dedicated FDTD reflection walls.',
  },
  epidaurus: {
    citation: 'N. F. Declercq & C. S. A. Dekeyser — J. Acoust. Soc. Am. 121 (2007)',
    url: 'https://doi.org/10.1121/1.2709842',
    titleIt: 'Filtro acustico dei 55 gradoni in calcare (~500 Hz) al Teatro di Epidauro',
    titleEn: '500 Hz Acoustic Diffraction Filter at Ancient Epidaurus Theatre',
    findingIt:
      'Simulazioni numeriche pubblicate su JASA hanno dimostrato che le 55 file periodiche di sedili in calcare attenuano vento e brusio di fondo sotto ~500 Hz, lasciando passare con chiarezza le frequenze vocali oltre 500 Hz fino a 60 metri.',
    findingEn:
      'Peer-reviewed JASA numerical modeling proved the periodic stepped limestone seating rows attenuate background noise below ~500 Hz while passing clear speech harmonics above 500 Hz across the cavea.',
    appNoteIt:
      'Modella la cavea semicircolare a gradoni concentrici e l’orchestra centrale a 500 Hz con riflessione a pettine in FDTD e Web Audio.',
    appNoteEn:
      'Models the semicircular stepped cavea and central orchestra at 500 Hz with stepped-tier comb reflections in FDTD and Web Audio.',
  },
  'hagia-sophia': {
    citation: 'Prof. B. V. Pentcheva & J. S. Abel — Stanford "Icons of Sound" Project',
    url: 'https://hagiasophia.stanford.edu',
    links: [
      {
        labelIt: 'Stanford "Icons of Sound" — Modello acustico e IR dentro Santa Sofia',
        labelEn: 'Stanford "Icons of Sound" — Acoustic impulse measurements inside Hagia Sophia',
        url: 'https://hagiasophia.stanford.edu',
      },
      {
        labelIt: 'Pentcheva & Abel — Pubblicazioni su riverbero bizantino e cupola (Scholar)',
        labelEn: 'Pentcheva & Abel — Byzantine dome acoustics & reverberation papers (Scholar)',
        url: 'https://scholar.google.com/scholar?q=Pentcheva+Abel+Hagia+Sophia+Icons+of+Sound+acoustics',
      },
    ],
    titleIt: 'Grande Cupola e riverbero ~10–11 s a Santa Sofia (Istanbul)',
    titleEn: 'Icons of Sound: 10–11 s Reverberation under Hagia Sophia Dome',
    findingIt:
      'Misure con risposte all’impulso dentro Santa Sofia hanno registrato una coda di riverbero eccezionale (RT60 ~10–11 secondi) generata dalla cupola centrale da 31.8 m su quattro pennacchi e semicupole assiali.',
    findingEn:
      'Acoustic impulse tests inside Hagia Sophia captured an extraordinary ~10–11 s reverberation time sustained across the 31.8 m pendentive dome and flanking half-domes.',
    appNoteIt:
      'Modella la cupola centrale su 4 pennacchi e le due semicupole assiali con riverbero lungo da ~10.5 s in Web Audio e modi in FDTD.',
    appNoteEn:
      'Simulates the central pendentive dome flanked by twin half-domes, paired with ~10.5 s Web Audio convolution decay and 3D FDTD modes.',
  },
  'pisa-baptistery': {
    citation: 'Misure acustiche in-situ sul Battistero di San Giovanni (Pisa) — RT60 12–14 s',
    url: 'https://scholar.google.com/scholar?q=Pisa+Baptistery+acoustics+reverberation+415+Hz',
    titleIt: 'Auto-accompagnamento polifonico e picco 400–430 Hz al Battistero di Pisa',
    titleEn: 'Extreme 12–14 s Decay & ~415 Hz Resonance in Pisa Baptistery',
    findingIt:
      'Le misurazioni nella doppia calotta conico-emisferica hanno documentato un riverbero tra i più lunghi d’Europa (RT60 ~12–14 s a vuoto) con energia sostenuta attorno a ~400–430 Hz.',
    findingEn:
      'Field acoustic measurements inside the double conical-hemispherical dome recorded 12–14 s RT60 decay concentrating sustained harmonic energy around ~400–430 Hz.',
    appNoteIt:
      'Modella il cilindro circolare e la doppia volta interna conica/emisferica a 415 Hz con riverbero prolungato.',
    appNoteEn:
      'Models the cylindrical rotunda and inner conical/outer hemispherical vault at 415 Hz with long harmonic decay.',
  },
  'gol-gumbaz': {
    citation: 'Rilievi architettonici ed acustici sulla Galleria dei Sussurri — Gol Gumbaz (Bijapur)',
    url: 'https://scholar.google.com/scholar?q=Gol+Gumbaz+whispering+gallery+acoustics',
    titleIt: 'Galleria dei Sussurri da 37 m e 10–12 echi distinti (~130 ms)',
    titleEn: '37 m Whispering Gallery & 10–12 Echo Train (~130 ms)',
    findingIt:
      'Lungo il tamburo circolare rigido della grande cupola da 37 m le onde acustiche scorrono radenti alla parete generando 10–12 echi nitidi separati da ~130 ms.',
    findingEn:
      'Acoustic measurements inside the 37 m smooth plaster dome drum documented acoustic creeping waves producing 10–12 discrete audible echoes at ~130 ms intervals.',
    appNoteIt:
      'Modella la grande sala cubica, i pennacchi ad archi incrociati, la galleria superiore dei sussurri e la cupola con treno discreto d’echi in Web Audio.',
    appNoteEn:
      'Simulates the monumental cube chamber, intersecting arches, upper whispering drum, and dome with discrete 130 ms echo trains in Web Audio.',
  },
  'chakras-solfeggio': {
    citation: 'Sistema Tantrico 7 Chakra · Solfeggio (Puleo/Horowitz 1999) · Fisiologia 0.1 Hz & Sound Meditation (PubMed)',
    url: 'https://en.wikipedia.org/wiki/Chakra',
    links: [
      {
        labelIt: 'Tradizione dei 7 Chakra (Muladhara–Sahasrara) — Contesto storico-filosofico (Wikipedia)',
        labelEn: '7 Chakras Tradition (Muladhara–Sahasrara) — Historical & textual overview (Wikipedia)',
        url: 'https://en.wikipedia.org/wiki/Chakra',
      },
      {
        labelIt: 'Origine della solmisazione: Inno Ut queant laxis & Guido d’Arezzo (Wikipedia)',
        labelEn: 'Origins of Solfège: Ut queant laxis & Guido of Arezzo (Wikipedia)',
        url: 'https://en.wikipedia.org/wiki/Ut_queant_laxis',
      },
      {
        labelIt: 'Bernardi et al. (2001 · BMJ · PMID: 11751348) — Mantra yoga & ritmo respiratorio 0.1 Hz / HRV',
        labelEn: 'Bernardi et al. (2001 · BMJ · PMID: 11751348) — Yoga mantras, 0.1 Hz breathing & cardiovascular HRV',
        url: 'https://pubmed.ncbi.nlm.nih.gov/11751348/',
      },
      {
        labelIt: 'Kromenacker et al. (2018 · PMID: 29771730) — Respiro lento 0.1 Hz (4s+6s) & tono vagale',
        labelEn: 'Kromenacker et al. (2018 · PMID: 29771730) — 0.1 Hz slow breathing (4s+6s) & vagal HRV',
        url: 'https://pubmed.ncbi.nlm.nih.gov/29771730/',
      },
      {
        labelIt: 'Goldsby et al. (2017 · NIH PMC5871151) — Meditazione con campane tibetane su ansia & umore',
        labelEn: 'Goldsby et al. (2017 · NIH PMC5871151) — Singing bowl meditation effects on tension & mood',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5871151/',
      },
      {
        labelIt: 'Revisione sistematica NIH PMC (PMC12398246) — Campane tibetane e bilancio autonomico',
        labelEn: 'NIH PMC Systematic Review (PMC12398246) — Singing bowl sound meditation & stress reduction',
        url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12398246/',
      },
      {
        labelIt: 'Akimoto et al. (2018) & PMID: 38187834 — Effetti endocrini e HRV del canto/musica a 528 Hz',
        labelEn: 'Akimoto et al. (2018) & PMID: 38187834 — Endocrine & parasympathetic HRV response to 528 Hz',
        url: 'https://www.scirp.org/journal/paperinformation?paperid=87146',
      },
    ],
    titleIt: '7 Chakra, Solfeggio (396–963 Hz) & Fisiologia della Respirazione 0.1 Hz',
    titleEn: '7 Chakras, Solfeggio (396–963 Hz) & 0.1 Hz Breathing Physiology',
    findingIt:
      'Le associazioni tra i 7 Chakra e i 396–963 Hz derivano dalla tradizione meditativa contemporanea (non da risonanze anatomiche fisse). Esistono però studi peer-reviewed (PubMed) sulla respirazione lenta a 0.1 Hz (ciclo 10 s = 4s+6s) per attivazione vagale/HRV e sulle meditazioni con campane sonore e 528 Hz per riduzione dello stress.',
    findingEn:
      'Pairing the 7 Chakras with 396–963 Hz comes from modern meditation & numerological tradition rather than fixed anatomical resonances. However, peer-reviewed PubMed studies document vagal/HRV entrainment at 0.1 Hz slow breathing (10 s cycle = 4s+6s) alongside stress reduction from singing bowls and 528 Hz chanting.',
    appNoteIt:
      'Le 7 frequenze e colori pilotano loto yantra, piastra/orb stazionari e guida respiratoria 4s/6s (0.1 Hz).',
    appNoteEn:
      'Uses the 7 tones and colors to drive centered lotus yantra, standing-wave patterns, and a 0.1 Hz (4s/6s) breath pacing ring.',
  },
};

# IncuSync – Roadmap & Engineering Blueprint

Dieses Dokument definiert den modularen Entwicklungsplan für **IncuSync**. Der Fokus liegt auf einer iterativen Architektur: Beginnend mit einem autarken, rein clientseitigen Angular-MVP für Equalizer APO bis hin zur Full-Stack-Erweiterung und AutoEQ-Hardwarekompensation.

---

## 🎯 Vision & Scope

IncuSync überbrückt die Lücke zwischen klinischer Audiometrie (Tonaudiogrammen) und digitaler Audiowiedergabe an Desktop-Systemen. Ziel ist die verzerrungsfreie, gehörgerechte Signalkompensation für Gamer und Desktop-Nutzer mit sensorischem Hörverlust, ohne den Broadcast- oder Voice-Stream zu beeinträchtigen.

---

## Phase 1: MVP – The Desktop Audio Engine (Frontend First)

**Fokus:** Autarke Single-Page-Application (Angular, reines Client-Side Rendering, SCSS, Web Audio API, Canvas).

### 1.1 Project Setup & Design System

- [x] Angular Scaffolding (SSR deaktiviert für native Browser-API-Kompatibilität).
- [x] Konfiguration von SCSS & Design-Tokens (Dark-Mode, Studio-Hardware-Ästhetik: Deep Charcoal, anodisiertes Aluminium, LED-Akzente in Amber/Cyan).
- [x] Modularer Aufbau der Ordnerstruktur:
  - `core/` (Services, Singletons, Mathematical Engine)
  - `features/` (Dashboard, Fader-Panel, Canvas-Graph, A/B-Player)
    > **Abweichung:** umgesetzt als `pages/` (Seiten und ihre Bereiche, z. B. `pages/home/app-interface/`) und `layout/` (Header, Footer).
  - `shared/` (UI-Primitives, Custom Slider, Buttons, Pipes)
  - `models/` (Interfaces für Frequenzen, dB HL, Biquad-Parameter, Export-Profile)

### 1.2 Eingabematrix & Reactive Forms

- [x] Implementierung des Frequenz-Grids basierend auf Standard-Audiometrie:
  - Oktav-/Terzbänder: `125 Hz, 250 Hz, 500 Hz, 1 kHz, 2 kHz, 4 kHz, 8 kHz` (optional erweiterbar auf 1.5, 3, 6 kHz).
- [x] Kanalgetrennte Eingabe (Stereo: Linkes Ohr / Rechtes Ohr) im Bereich von `-10 dB HL bis 120 dB HL`.
  > Negative Werte ändern den Export nicht (POGO-Anhebung bleibt 0), sie erlauben nur das exakte Abschreiben des Audiogramms.
- [ ] Angular `ReactiveFormsModule` mit strikter Typisierung und Validierung.

### 1.3 Core Math Engine (`EqCalculatorService`)

- [ ] **Kompensationsformel:** Berechnung des Ziel-Gains anhand etablierter Anpassungsformeln (modifizierte Half-Gain-Rule: $\text{Gain} \approx 0.5 \times \text{dB HL}$ mit Gehörgangsresonanz-Dämpfung bei 3–4 kHz).
  > **Entschieden:** POGO (McCandless & Lyregaard, 1983), nur der Gain-Teil: $\text{Gain} = 0.5 \times \text{dB HL} + k(f)$ mit $k = -10$ dB bei 125/250 Hz, $-5$ dB bei 500 Hz, sonst 0; negative Werte → 0. Keine zusätzliche „ab 20 dB HL“-Schwelle. Die Gehörgangsresonanz-Dämpfung entfällt, denn sie hängt beim Kopfhörer vom Modell ab und gehört zur OPRA-Korrektur in Phase 2. Die 125-Hz-Korrektur ist eine eigene Annahme, POGO nennt dafür keinen Wert.
  > **Edit:** Abgelöst durch **NAL-R** (Byrne & Dillon, 1986) in `core/calculations/nal-r.ts`: $\text{Gain} = 0.15 \times \text{Durchschnitt}_{500, 1000, 2000} + 0.31 \times \text{dB HL} + k(f)$ mit $k = -17$ (250 Hz), $-8$ (500 Hz), $+1$ (1 kHz), $-1$ (2 kHz), $-2$ (4 kHz). Konstanten aus dem Anhang von Zhang et al. 2010 (PMC2836422).
  >
  > - Obergrenze **20 dB** statt 30 dB, Lautstärke-Hinweis ab **15 dB** statt 20 dB.
  > - Eigene Regeln: 125 Hz und Frequenzen ohne Hörverlust werden nie angehoben. 8 kHz nutzt den Wert von 6 kHz ($-2$), weil NAL-R dort endet.
  > - Grenzen: Werte über **60 dB HL** zählen als 60, ein Hinweis erklärt den Grund und rät zum Akustiker. Der Export bleibt an. 8 kHz wird ab 70 dB HL gar nicht angehoben.
  >   - Warum keine Export-Sperre ab 70 dB HL (fachliche Empfehlung): Die Anhebung ist bei 80 dB HL höchstens so stark wie bei 60, eine Sperre würde die Datei nicht sicherer machen, sondern nur Leute ausschließen. So bekommt jeder die höchstmögliche Anpassung innerhalb der Grenzen.
  >   - Was die Grenze nicht verhindert: dass jemand die Lautstärke zu weit aufdreht. Davor warnt der Hinweis.
- [ ] **Digital Headroom Management:** Dynamische Pre-Amp-Kalkulation:
      $$\text{PreAmp} = -\max(\text{Gain}_{\text{left}}, \text{Gain}_{\text{right}}) - 1.0\text{ dB}$$
      Verhindert digitales Clipping bei Anhebungen vollständig.
- [ ] **Interpolation:** Glättung der Kurve zwischen Stützpunkten zur Vermeidung extremer Phasenverzerrungen.

### 1.4 Visual Engine (HTML5 Canvas Curve)

> **Abweichung:** Der Audiogramm-Graph ist als **SVG statt Canvas** umgesetzt (`app-interface.html`).

- [x] Dynamisches Zeichnen des Audiogramm-Koordinatensystems (Frequenzen logarithmisch skaliert, dB-Skala invertiert nach medizinischem Standard: 0 dB oben, Hörverlust nach unten abfallend).
  > **Offen:** Die x-Positionen sind gleichmäßig nach Index verteilt. Bei reinen Oktaven entspricht das einer Log-Skala, mit 1,5 / 3 / 6 kHz nicht mehr.
- [ ] Zeichnen der individuellen Hörschwellen (Blau = Links, Rot = Rechts; Kennzeichnung mit Kreuzen und Kreisen).
- [ ] Echtzeit-Rendering der berechneten Filterkurve bei Fader-Bewegung via `requestAnimationFrame`.

### 1.5 In-Browser Live A/B-Testing Engine (Web Audio API)

- [x] Initialisierung eines browser-nativen `AudioContext`.
- [x] Implementierung eines Audioplayers mit integriertem, dynamischem Referenz-Audiofile.
- [x] Aufbau einer seriellen Filterkette (`BiquadFilterNode` Daisy Chain) für jedes Frequenzband.
- [x] Dynamisches Patching: Fader-Bewegungen aktualisieren die `gain.value`-Parameter der jeweiligen Biquad-Filter ohne Audio-Dropouts.
- [x] Bypass-Schalter (Clean vs. Calibrated) für den direkten A/B-Hörvergleich im Browser.

> **Edit:** Umgesetzt als schmale Anzeige im Panel (`AbPlayer`), den Klang macht der Service `AbPlayback`.

- Aussehen wie die Kurve darüber, beide nutzen das Mixin `glass-display`. Vorher waren es acht Tasten und zwei Textblöcke im Gerät. Der Hinweis zum Hören steht jetzt als Zeile unter dem Gerät. In der Demo erklärt eine Notiz am „i“ neben „Hearing loss“, warum der Player nur typische Hörverluste abspielt.
- Klangweg: Aufnahme → Pre-Amp → pro Ohr 7 Glockenfilter (`EqCalc.filters`). „Original“ setzt alle Filter auf 0 dB, dann ändern sie nichts. Es gibt also nur eine Kette, und beim Umschalten springt nichts.
- Der Pre-Amp gilt für beide Versionen, der Bass bleibt gleich laut. Gemessen mit beiden Aufnahmen und fünf Audiogrammen: Spitze höchstens −3.6 dB, nichts übersteuert.
- Start mit „Corrected“, der lauteren Version. Wer dort die Lautstärke einstellt, erlebt beim Umschalten nur leiser.
- Aufnahmen austauschen: Datei nach `public/assets/audio/`, Zeile in `ab-player/tracks.ts`. Beide sind CC0: „The Raven“ (LibriVox) und „Midnight Cruiser“ (Zane Little Music).
- **Bekannte Grenze:** An den sieben Frequenzen klingt der Player wie der Export, dazwischen etwas leiser: 2 bis 4 dB um 5–6 kHz bei den Beispielen, höchstens etwa 5 dB. Grund: Der Export ist ein `GraphicEQ` mit geraden Strecken, der Player nutzt Glocken. Halboktav-Filter oder ein kleineres Q bringen wenig oder machen `correctFilterGains` instabil.
- Weggelassen: eigene Dateien, Fortschrittsbalken, Lautstärkeregler, Pegelanzeige.

### 1.6 Export Engine (Equalizer APO Target)

- [x] Parser-Implementierung zur Generierung des nativen Equalizer APO Formats:
  - Setzen des globalen Pre-Amps.
  - Stereospezifische Zuweisung (`Channel: L` und `Channel: R`).
  - Formatierung als `GraphicEQ` oder parametrische Filterkette (`Filter: ON PK Fc ... Hz Gain ... dB Q ...`).
    > **Entschieden:** parametrische Filterkette (`PK`), kein `GraphicEQ`.
    > **Edit:** Abgelöst durch Export-Schritt 6: Export als **`GraphicEQ`**.
- [x] One-Click Client-Download der generierten `config.txt` via Blob-API.
  > Seit Export-Schritt 4.5 kommen die Werte aus dem Audiogramm (`EqCalc.exportConfig`).

#### Umsetzungsplan Export

- [x] **1. Durchstich:** `ExportBtn` meldet den Klick per `output()`, der `Export`-Service lädt Text per Blob/Object-URL herunter, `AppInterface` ruft `configDownload()` auf (noch mit Platzhalter-Text).
- [x] **2. Datenmodell** (`models/interfaces.ts`):
  - `FilterConfig`: eine Filterzeile (`frequency` in Hz, `gain` in dB, `qFactor`).
  - `ExportConfig`: `preAmp` (dB, immer negativ, gemeinsam für beide Ohren) + `leftEar` / `rightEar` als `FilterConfig[]`.
- [x] **3. Generator** (`core/generators/equalizer-apo.ts`): reine Funktion `buildEqualizerConfiguration(preset: ExportConfig): string` mit Hilfsfunktion `buildFilterLines`, testgetrieben mit Vitest (5 Tests).
  - Zahlenformat: Frequenz 0, Gain 1, Q 2, Pre-Amp 1 Nachkommastelle; keine `.0`, kein `-0`, immer Punkt.
  - Jede Zeile endet mit `\n`; ein Ohr ohne Filter erzeugt nur seine `Channel:`-Zeile.
  - Eingebaut in `AppInterface.configDownload()`, vorerst mit festen Beispielwerten.
- [x] **4. Anschluss an `EqCalc`:** Werte als Signals, Gain- und Pre-Amp-Berechnung, Export-Button `disabled`, solange beide Ohren komplett 0 sind.
  - [x] **4.1** Ohr-Werte und aktives Ohr in `EqCalc` als Signals (`update` mit neuem Array); ungenutzten Import `EqCalc` in `models/interfaces.ts` entfernt (Modelle sollen nichts aus `services/` importieren).
  - [x] **4.2** Gain nach **POGO** (siehe 1.3): reine Funktion `calculatePogoGain(frequency, hearingLossDb)` in `core/calculations/pogo.ts`, mit Obergrenze 30 dB, testgetrieben (4 Tests).
  - [x] **4.3** Pre-Amp **sicher nach unten** runden (z. B. −30.4 → −31), das gehört zur Berechnung, nicht in den Generator: reine Funktion `calculatePreAmp(gainsDb)` in `core/calculations/pre-amp.ts` (3 Tests).
  - [x] **4.4** Filter-Gains korrigieren: `correctFilterGains` und `combinedGainDb` in `core/calculations/filter-curve.ts` (5 Tests). Benachbarte PK-Filter überlappen sich und addieren sich an den Flanken: Bei flach 40 dB HL ist das Ziel 20 dB, unkorrigierte Filter liefern bis zu 31.8 dB. Die Korrektur misst 100-mal die Summe an jeder Mittenfrequenz und verschiebt jeden Gain um die Abweichung vom Ziel.
    - Gerechnet mit der analogen Filterformel aus dem Audio EQ Cookbook (ohne Abtastrate). Die echten Digitalfilter liegen bei 4–8 kHz bis ~1 dB darunter, also auf der sicheren Seite.
    - Filter-Gains dürfen leicht negativ werden: Eine kleine Absenkung gleicht das Überschwappen vom starken Nachbarn aus.
    - Der Pre-Amp kommt aus den **POGO-Zielen**, nicht aus den korrigierten Filter-Gains. Die sind kleiner, der Pre-Amp wäre sonst zu knapp.
    - Seit Schritt 6 nicht mehr im Export; bleibt für den A/B-Player (Web Audio hat PK-Filter eingebaut).
  - [x] **4.5** `ExportConfig` als `computed()` (`EqCalc.exportConfig`): POGO-Ziele mit Q 1.41 → `correctFilterGains` → Filter, Pre-Amp aus den Zielen; ersetzt die festen Werte in `configDownload()`. Liegt im Service statt in der Komponente, weil später auch der A/B-Player dieselben Filter braucht.
  - [x] **4.6** Export-Button `disabled`, solange beide Ohren komplett 0 sind: `ExportBtn` hat ein `input()` `disabled`, `EqCalc.hasHearingLoss` (`computed`) liefert den Wert.
  - [x] > **Edit:** Obergrenze für den Gain pro Filter: **30 dB** (`MAX_GAIN_DB` in `pogo.ts`). Bei sehr großem Hörverlust würde POGO sonst Anhebungen liefern, bei denen Kopfhörer verzerren; dann ist ein Hörgerät die bessere Lösung.
- [x] > **Edit:** **5. Lautstärke-Hinweis** ab einem maximalen Gain von **20 dB** (nach POGO = 40 dB HL, mittelgradiger Hörverlust):
  - Hinweis in der App neben dem Export-Button: Lautstärke einmal vorsichtig einstellen und nicht weiter hochdrehen; optional ein Limiter-Plugin (VST) in Equalizer APO.
  - Derselbe Hinweis als `#`-Kommentarzeile oben in der `config.txt` (Equalizer APO ignoriert `#`-Zeilen).
  - Hintergrund: Der Pre-Amp schützt nur vor digitalem Übersteuern, nicht vor zu hoher Lautstärke im Ohr. Die 20-dB-Grenze ist eine eigene Festlegung, es gibt keinen Standardwert.
  - Umgesetzt: `EqCalc.needsVolumeWarning` (`computed`, Grenze `VOLUME_WARNING_GAIN_DB`, gemessen an den POGO-Zielen), `ExportConfig.volumeWarning`, Kommentarzeile im Generator.
  - > **Edit:** Der Hinweis ist allgemeingültig formuliert (ohne Limiter-Empfehlung) und steht in der App **immer** unter dem Export-Button, nicht erst ab 20 dB. Die `#`-Zeile in der `config.txt` kommt weiterhin erst ab 20 dB.
- [x] > **Edit:** **6. Export als `GraphicEQ` statt PK-Filter** (nach dem Praxistest mit eigenem Audiogramm in Equalizer APO):
  - Pro Ohr eine Zeile `GraphicEQ: 125 0; 250 0; …; 8000 30; 16000 0` mit den **POGO-Zielen direkt**, ohne Korrektur.
  - Gründe: Die Kurve geht durch die Punkte und ist dazwischen gerade. Mit PK fehlten im Praxistest bei 6 kHz ~6 dB (24 statt 30). Es gibt keinen Rechentrick zwischen POGO und Datei, Halboktaven wären nur weitere Punkte, und im Editor erscheint eine Kurve statt 14 Zeilen.
  - Schlusspunkt eine Oktave über dem höchsten Punkt mit 0 dB (bei 8 kHz → `16000 0`), weil GraphicEQ den letzten Wert sonst flach bis 20 kHz durchzieht.
  - Pre-Amp unverändert aus den Zielen: Die Kurve steigt nie über ihren höchsten Punkt.

**Entscheidungen:**

- Download-Methode bekommt Inhalt und Dateinamen als Parameter (unabhängig vom Format).
- Jeder Filter hat eine eigene Frequenz, kein festes 7er-Array (Halboktaven wie 1,5 / 3 / 6 kHz und OPRA-Profile müssen passen).
- Pre-Amp gemeinsam für beide Ohren, damit das Verhältnis zwischen links und rechts erhalten bleibt.
- Das Modell hält nur Zahlen; `GraphicEQ:`, `L`/`R` und den Schlusspunkt schreibt der Generator.
- Generator als reine Funktion statt Service: kein Zustand, kein `inject()`, Tests ohne `TestBed`.
- Rechnen und Drucken getrennt: Der Generator formatiert nur, Gain und Pre-Amp berechnet Schritt 4.
- Die Datei endet mit `\n` (Konvention für Textdateien, nichts klebt beim Anhängen aneinander).
- Gain-Formel POGO statt NAL-R: linear (passt zu statischen PK-Filtern), etabliert, und die NAL-R-Konstanten sind in den Quellen widersprüchlich.
  > **Edit:** Umgestellt auf NAL-R, die Konstanten sind geklärt (siehe 1.3).
- IncuSync ersetzt keine Hörgeräte-Anpassung; ein Hinweis dazu gehört in die App.
  > **Edit:** Steht im Footer und in der FAQ. Ob IncuSync ein Medizinprodukt ist, ist offen (siehe 1.11).
- Für den Kopfhörer-EQ zählt die Luftleitung im Audiogramm, nicht die Knochenleitung.

### 1.7 FAQ

- [x] > **Edit:** Section „Questions, answered“ unter der Anleitung auf Home (`Faq` in `pages/home/faq/`). Zwei Tasten schalten zwischen „General & Tech“ und „Troubleshooting“ um, die Fragen klappen einzeln auf.
  - Beide Listen liegen übereinander, die andere ist nur unsichtbar. So bleibt die Section beim Umschalten gleich hoch, und geöffnete Antworten bleiben offen.
  - Alle Texte stehen als zwei Arrays in `faq-entries.ts`. Die Reihenfolge dort ist die Reihenfolge auf der Seite, `steps` ist optional und wird zur nummerierten Liste.
  - Neu ist „Who is IncuSync not for?“ nach fachlichem Rat: Kinder, schwankender oder schnell wachsender Hörverlust, ungeklärter Unterschied zwischen den Ohren oder zwischen Luft- und Knochenleitung, starke Geräuschempfindlichkeit, Tinnitus, der mit der Lautstärke wächst.
  - Equalizer APO braucht die Audioverbesserungen von Windows. Wer sie ausschaltet, hört keinen Unterschied (Quelle: Wiki von Equalizer APO).
  - Weggelassen: der Vergleich mit normal Hörenden und die Frage nach dem Bass-Geschmack.
  - Offen: Wenn der Export online wieder an ist, kommt „Not sure if this is for you?“ mit Link zur FAQ neben den Button.

### 1.8 Eingewöhnungsstufe

- [x] > **Edit:** Drehknopf „Adaptation %“ mit den Stufen 20 / 40 / 60 / 80 / 100 % (`AdaptationKnob`, `EqCalc.acclimatization`). Skaliert die POGO-Anhebung; Pre-Amp, „Start quiet“-LED, Bandwerte, EQ-Kurve und Export folgen automatisch.
  - Grund: Beim Praxistest wirkte 100 % POGO zu grell. Akustiker starten neue Hörgeräte ebenfalls unter dem Zielwert und steigern über Wochen.
  - Bedienung: ziehen (hoch/rechts = mehr), Klick = nächste Stufe, Klick auf eine Zahl springt dorthin, Pfeiltasten/Home/End per Tastatur.
  - Standard bleibt 100 %, damit bestehende Exporte gleich bleiben.

### 1.9 Zweisprachigkeit

- [ ] > **Edit:** Seite auf Deutsch und Englisch. Die `#`-Hinweiszeile in der exportierten `config.txt` (bisher deutsch) folgt dann der gewählten Sprache.

### 1.10 Anleitung nach dem Export

- [x] > **Edit:** Section „From config.txt to your ears“ unter dem Export auf Home (`Tutorial` in `pages/tutorial/`). Fünf Karten als Ziehharmonika: eine ist offen, die anderen sind schmale Streifen mit senkrechter Beschriftung, darüber „1 of 5“.
  1. Equalizer APO installieren (Link zu SourceForge).
  2. Im Device Selector nur die Kopfhörer anhaken, dann neu starten.
  3. `config.txt` laden: per Explorer in `C:\Program Files\EqualizerAPO\config\` ersetzen oder im Editor öffnen (Strg + O) und per „Speichern unter…“ ersetzen.
  4. Im Analysepanel prüfen: Das Maximum liegt unter 0 dB.
  5. Leise anfangen: Lautsprecher-Symbol in der Taskleiste.
  - Echte Screenshots aus Equalizer APO 1.4.2 und Windows 11 mit Demowerten (`public/assets/images/setup-steps/`), ohne persönliche Daten.
  - Nur grau und weiß: Die LED leuchtet bei der offenen Karte. Rot und Cyan bleiben den Ohren vorbehalten.
  - Die Streifen sind Buttons mit `aria-expanded`, geschlossene Inhalte sind `inert`. Bei „Bewegung reduzieren“ klappen die Karten ohne Animation um.
  - Offen: Die Screenshots sind deutsch (siehe 1.9). Der Link „Not working? Read the FAQ“ entfällt, die FAQ steht direkt darunter.

### 1.11 Demo-Modus

- [x] > **Edit:** In der öffentlichen Version auf GitHub Pages ist der Export aus. Unter dem Button steht zum Ausklappen, warum, und darunter eine Beispiel-`config.txt` aus erfundenen, milden Werten.
  - Grund: Offen ist, ob IncuSync als Medizinprodukt gilt (Audiogramm und Anpassformel deuten auf den Ausgleich eines Hörverlusts). Bis das geklärt ist, gibt es keinen Download.
  - Schalter `exportEnabled` in `src/environments/`: `false` für den Produktions-Build, `true` für `ng serve` und die Tests.
  - Der A/B-Player (1.5) hängt am selben Schalter: Öffentlich spielt er nur drei typische Hörverluste aus dem Hörforschungsprojekt Clarity (`ab-player/example-audiograms.ts`), lokal die eigenen Werte.
  - Footer: „is not a medical device“ entfernt, weil das der offenen Frage widerspricht.
  - Offen: Die Anleitung (1.10) und die Feature-Karte „Equalizer APO Export“ setzen den Download noch voraus.

### 1.12 Impressum & Datenschutz

- [x] > **Edit:** `/imprint` und `/legal-notice` (Datenschutzerklärung) haben Inhalt statt Platzhalter, beide nutzen `legal/legal.scss`. Keine Cookies, kein Tracking, Schriften liegen lokal; genannt wird GitHub als Hoster, weil dort IP-Adressen gespeichert werden.
  - Ohne Hinweis auf die EU-Plattform zur Streitbeilegung: Sie wurde am 20. Juli 2025 abgeschaltet.
- [ ] > **Edit:** **Umzug zu Hetzner** (`incusync.de`), falls es ein eigenes Hosting gibt:
  - Abschnitt „Hosting“ in der Datenschutzerklärung auf Hetzner umschreiben und einen Vertrag zur Auftragsverarbeitung mit Hetzner abschließen.
  - `--base-href` von `/incu-sync/` auf `/` ändern und den Deploy-Workflow anpassen.
  - Den Webserver so einstellen, dass Unterseiten wie `/imprint` auch direkt aufgerufen funktionieren.

### 1.13 Danksagung

- [x] > **Edit:** Section „Thank you, Equalizer APO“ als Abschluss von Home (`Thanks` in `pages/home/thanks/`): Dank an die Entwickler, Link zum Projekt und der Hinweis, dass IncuSync unabhängig ist.
  - Aufgebaut wie der Export-Bereich, aber mit einfachem Link statt Button. Die leuchtende Überschrift ist dafür ein Mixin geworden (`glow-headline`), das beide nutzen.
  - Der Name stammt von der Projektseite auf SourceForge.

---

## Phase 2: Hardware Compensation & Advanced Hub

**Fokus:** Akustische Perfektionierung durch Einbezug von Kopfhörer-Messwerten und erweiterte Desktop-Routing-Ziele.

### 2.1 AutoEQ-Datenbank-Integration

- [ ] Anbindung an den offenen Datensatz von _AutoEQ_ (Messungen von Harman-, Rtings- oder Oratory1990-Targets).
- [ ] Suchmaske für tausende Over-Ear- und In-Ear-Kopfhörermodelle.
- [ ] **Dual-Matrix-Kalkulation:**
      $$\text{Finale Kurve} = \text{Gehörkompensation (dB HL)} + \text{AutoEQ-Hardwarekorrektur}$$
- [ ] Automatisches Nachjustieren des Pre-Amps auf Basis der kombinierten Gesamtkurve.
- [ ] > **Edit:** **Output-Begrenzung (Limiter)** mit der Unbehaglichkeitsschwelle (US) aus dem Audiogramm, angelehnt an den Output-Teil von POGO. Braucht eine erweiterte Eingabe (US-Werte) und einen Bezug zwischen digitalem Pegel und Lautstärke im Ohr (Windows-Lautstärke, Kopfhörer).
- [ ] > **Edit:** **Idee: Kompressor pro Frequenzband**, der leise Stellen stark anhebt und laute kaum, wie in modernen Hörgeräten. Das würde bei großem Hörverlust (über 60 dB HL) mehr bringen als ein Equalizer, der beides gleich stark anhebt.
  - Equalizer APO kann das nicht selbst, es bräuchte ein VST-Plugin.
  - Vorher klären: Rückt IncuSync damit noch näher an ein Hörgerät, also an ein Medizinprodukt (siehe 1.11)?
  - Kein Ersatz dafür: die anderen Bänder absenken. Zusammen mit dem Pre-Amp ergibt das dieselbe Kurve wie eine höhere Obergrenze.

### 2.2 Desktop Export Hub (Strategy Pattern)

Erweiterung der Export-Architektur über getrennte Strategy-Klassen:

- [ ] **Peace Equalizer:** Generierung nativer `.peace`-Preset-Dateien.
- [ ] **Voicemeeter:** Export von XML-Konfigurationen für das Routing auf isolierte Hardware-Outs (A1/A2), um den Broadcast-Stream sauber zu halten.
- [ ] **Custom Parametric Hub:** Generischer Export als CSV/JSON zur manuellen Übertragung in DAWs, RME TotalMix oder MiniDSP-Hardware.

---

## Phase 3: Full-Stack Expansion & Automation

**Fokus:** Datenspeicherung, Persistenz, Accounts und Bildverarbeitung via Backend.

### 3.1 Backend-Architektur (Python & Django REST Framework)

- [ ] Entwurf und Bereitstellung einer RESTful API.
- [ ] Token-basierte Authentifizierung (JWT) für personalisierte Nutzerkonten.
- [ ] Datenmodelle:
  - `UserProfile` (Präferenzen, Standard-Hardware)
  - `AudiogramSession` (Historische Messungen mit Zeitstempel, Arzt-Notizen, Timestamp)
  - `FrequencyDataPoint` (Frequenz, Seite, dB HL, Gain)

### 3.2 Gehör-Historie & Verlaufsanalyse

- [ ] Frontend-Dashboard zur Anzeige des Hörverlaufs über mehrere Jahre (Trendanalyse).
- [ ] Vergleichsansicht zweier historischer Audiogramme (z. B. 2024 vs. 2026).
- [ ] Warnhinweise bei signifikanten Schwellenwert-Verschlechterungen (medizinischer Hinweis zur Konsultation eines HNO-Arztes).

### 3.3 Computer Vision / OCR-Integration

- [ ] Datei-Upload (PDF, JPG, PNG) für abfotografierte/gescannte Arztbefunde.
- [ ] Backend-Pipeline (OpenCV / KI-Vision-Modelle):
  - Erkennung des Achsenkreuzes (Frequenz- und Dezibelskala).
  - Isolierung der roten Kreis- (Rechts) und blauen Kreuz-Punkte (Links).
  - Koordinatentransformation von Pixelwerten in diskrete dB HL-Werte.
- [ ] Interaktiver Preview-Modus im Frontend: Der Nutzer bestätigt oder korrigiert die erkannten Marker vor der Berechnung.

---

## 🚫 Scope-Ausschlüsse (Archived Decisions)

- **Keine mobilen EQ-Exporte (Wavelet, Poweramp etc.):** Moderne Hörsysteme kompensieren über Bluetooth (ASHA / MFi) am Smartphone bereits vollautomatisch. Ein zusätzlicher Software-EQ würde zu Doppelverstärkung und Verzerrung führen. Der Fokus bleibt strikt auf unkompensierten Desktop-Kopfhörer-Umgebungen.
- **Kein Dynamic Layering (Gaming-/Cinematic-Presets):** IncuSync bleibt ein medizinisches Präzisionswerkzeug. Künstliche Bass-Boosts oder Surround-Effekte verwässern den linearen Korrekturansatz.

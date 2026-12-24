# IncuSync

**Bridging the gap between medical hearing data and digital audio precision.**

**[Live-Demo](https://miloo-p.github.io/incu-sync/)** · [Roadmap](ROADMAP.md)

## Über das Projekt

IncuSync ist ein inoffizielles Konfigurationstool für Equalizer APO. Es automatisiert den komplexen Prozess, systemweite Audio-Equalizer-Einstellungen basierend auf medizinischen Messwerten vorzunehmen. Das Tool schlägt die direkte Brücke zwischen einem Tonaudiogramm und einer sofort nutzbaren Equalizer-APO-Konfigurationsdatei.

## Die Mission

Als schwerhöriger Gamer und Mediengestalter erlebte ich einen prägenden Moment, als ich mein PC-Audio zum ersten Mal exakt anhand meiner medizinischen Daten kalibrierte: Der akustische "Nebel" lichtete sich und ich konnte Details hören, die mir jahrelang verborgen blieben.

IncuSync entsteht aus dem Antrieb, diese technische Hürde abzubauen und dieses Erlebnis der absoluten Klarheit für jeden zugänglich zu machen – ohne dass tiefgreifendes Wissen über Audio-Routing oder Frequenzbänder nötig ist.

## Features

- **Audiogramm eingeben:** Sieben Frequenzen von 125 Hz bis 8 kHz, für jedes Ohr einzeln oder für beide zusammen. Die Werte lassen sich eintippen oder direkt in der Kurve ziehen.
- **Anhebung berechnen:** Nach der Anpassungsformel NAL-R, mit eigenen Grenzen: höchstens 20 dB, und Werte über 60 dB HL zählen als 60. Der Pre-Amp wird automatisch so gesetzt, dass nichts übersteuert.
- **Langsam eingewöhnen:** Ein Drehregler senkt die Anhebung auf 20 bis 80 %, solange der neue Klang noch ungewohnt ist.
- **Vorher und nachher hören:** Der A/B-Player schaltet bei Sprache und Musik direkt im Browser zwischen Original und Korrektur um.
- **Exportieren:** Eine fertige `config.txt` für Equalizer APO per Klick, dazu eine bebilderte Anleitung und eine FAQ.
- **Privat bleiben:** Alles wird im Browser berechnet. Das Audiogramm wird weder gespeichert noch verschickt.

## Was in der Live-Demo anders ist

IncuSync arbeitet mit Hörtestdaten und könnte deshalb nach EU-Recht als Medizinprodukt gelten. Bis das geklärt ist, ist der Export in der Live-Demo ausgeschaltet, und der A/B-Player spielt nur drei typische Hörverluste statt eigener Werte.

Der Export selbst ist fertig und in Equalizer APO getestet. Die Berechnung steht in [`nal-r.ts`](src/app/core/calculations/nal-r.ts), die Datei baut [`equalizer-apo.ts`](src/app/core/generators/equalizer-apo.ts).

## Geplant

- Website auf Deutsch und Englisch
- Ausgleich des Kopfhörer-Frequenzgangs
- Export für weitere Programme, zum Beispiel Peace und Voicemeeter
- Backend mit Django für Nutzerkonten und den Hörverlauf
- Audiogramme per Foto oder Scan einlesen

## Tech-Stack

- **Frontend:** Angular 21 (Standalone Components, Signals), TypeScript, SCSS
- **Audio:** Web Audio API mit einer Filterkette pro Ohr
- **Grafik:** SVG für das Audiogramm, HTML5 Canvas für die Animationen
- **Tests:** Vitest
- **Deployment:** GitHub Actions und GitHub Pages
- **Design:** Eigene dunkle Oberfläche im Look von Studio-Hardware, konzipiert in Figma

## Aufbau

- [`src/app/core`](src/app/core): Berechnung, Export und Audio-Wiedergabe
- [`src/app/pages`](src/app/pages): die Seiten und ihre Bereiche, das Gerät liegt in [`app-interface`](src/app/pages/home/app-interface)
- [`src/app/shared`](src/app/shared): wiederverwendbare Komponenten und Pipes
- [`src/styles`](src/styles): Design-Tokens und Mixins

## Projektstatus

IncuSync entsteht im Rahmen meiner Weiterbildung zum Full-Stack-Entwickler. Eingabe, Berechnung, A/B-Player und Export sind fertig. Als Nächstes wird die Website zweisprachig, danach folgen der Kopfhörer-Ausgleich und das Backend.

## Danksagung & Disclaimer

Dieses Projekt wäre ohne die herausragende Arbeit der Entwickler von Equalizer APO nicht möglich. IncuSync ist ein unabhängiges Community-Projekt und steht in keiner offiziellen Verbindung zu den Entwicklern von Equalizer APO. Es dient als eigenständiges Utility, um die Nutzung dieser großartigen Software für eine breitere Zielgruppe zugänglich zu machen.

IncuSync ersetzt weder ärztlichen Rat noch eine Hörgeräte-Anpassung.

<br>

<details>
<summary>🇬🇧 <strong>English Version (Click to expand)</strong></summary>

# IncuSync

**Bridging the gap between medical hearing data and digital audio precision.**

**[Live demo](https://miloo-p.github.io/incu-sync/)** · [Roadmap (German)](ROADMAP.md)

## About the Project

IncuSync is an unofficial configuration tool for Equalizer APO. It automates the complex, manual process of setting up system-wide audio equalizer configurations based on medical data. The tool creates a direct bridge between a standard medical pure-tone audiogram and a ready-to-use Equalizer APO configuration file.

## The Mission

As a hard-of-hearing gamer and media designer, I experienced a defining moment when I accurately calibrated my PC audio based on my medical data for the first time: The acoustic "fog" lifted, and I could hear details that had been hidden from me for years.

IncuSync was born out of the drive to remove this technical barrier and make this experience of absolute clarity accessible to everyone—without requiring in-depth knowledge of audio routing or frequency bands.

## Features

- **Enter your audiogram:** Seven frequencies from 125 Hz to 8 kHz, for each ear separately or for both at once. Type the values or drag them right in the curve.
- **Calculate the boost:** Based on the NAL-R fitting formula, with limits of its own: never more than 20 dB, and values above 60 dB HL count as 60. The pre-amp is set automatically so that nothing clips.
- **Get used to it slowly:** A knob lowers the boost to between 20 and 80 % while the new sound still feels unfamiliar.
- **Hear before and after:** The A/B player switches between the original and the corrected sound right in the browser, with speech and music.
- **Export:** A finished `config.txt` for Equalizer APO in one click, along with an illustrated setup guide and an FAQ.
- **Stay private:** Everything is calculated in the browser. Your audiogram is neither stored nor sent anywhere.

## What Is Different in the Live Demo

IncuSync works with hearing test data, which could make it a medical device under EU law. Until this is clarified, the export is switched off in the live demo, and the A/B player only plays three typical hearing losses instead of your own values.

The export itself is finished and tested in Equalizer APO. The calculation lives in [`nal-r.ts`](src/app/core/calculations/nal-r.ts), and [`equalizer-apo.ts`](src/app/core/generators/equalizer-apo.ts) builds the file.

## Planned

- Website in German and English
- Compensation for the frequency response of your headphones
- Export for more programs, such as Peace and Voicemeeter
- Django backend for user accounts and hearing history
- Reading audiograms from a photo or scan

## Tech Stack

- **Frontend:** Angular 21 (standalone components, signals), TypeScript, SCSS
- **Audio:** Web Audio API with one filter chain per ear
- **Graphics:** SVG for the audiogram, HTML5 Canvas for the animations
- **Tests:** Vitest
- **Deployment:** GitHub Actions and GitHub Pages
- **Design:** Custom dark UI with a studio hardware look, designed in Figma

## Structure

- [`src/app/core`](src/app/core): calculation, export and audio playback
- [`src/app/pages`](src/app/pages): the pages and their sections, the device is in [`app-interface`](src/app/pages/home/app-interface)
- [`src/app/shared`](src/app/shared): reusable components and pipes
- [`src/styles`](src/styles): design tokens and mixins

## Project Status

I am building IncuSync as part of my training as a full-stack developer. Input, calculation, A/B player and export are finished. Next, the website will become bilingual, followed by headphone compensation and the backend.

## Acknowledgments & Disclaimer

This project would not be possible without the outstanding work of the Equalizer APO developers. IncuSync is an independent community project and is not officially affiliated with the developers of Equalizer APO. It serves as a standalone utility to make this fantastic software accessible to a broader audience.

IncuSync does not replace medical advice or a hearing aid fitting.

</details>

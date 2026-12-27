# Kraft

Trainingslogbuch fürs Handy: Übungen als Kacheln, Gewicht und Wiederholungen pro Session, Verlauf mit Diagramm, Bouldern (Grade 1–8) und Klettern (Fontainebleau-Grade) mit Route und Ergebnis, eigene Trainingstage und ein Neuro-Protokoll nach Lars Lienhard.

**App:** https://makrahl.github.io/kraft/

## Installieren (Android)

1. Den Link oben in **Firefox** öffnen (nicht im privaten Modus).
2. Menü ⋮ → *Installieren* oder *Zum Startbildschirm hinzufügen*.
3. Kraft startet danach wie eine normale App, auch offline im Gym.

## Daten

Alle Daten liegen **nur auf dem eigenen Handy** (localStorage). Jeder Eintrag gehört Daniel oder Martin; die Häkchen „Wer trainiert?“ legen fest, für wen eingetragen und angezeigt wird. Über **Senden** (Link in einer Nachricht oder Datei) und **Empfangen** kommen Einträge auf das andere Handy; dort werden sie ergänzt, nicht überschrieben.
Über das Regler-Symbol oben rechts → **Backup speichern/teilen** und **Backup laden** (z. B. bei Handywechsel).

## Aufbau

- `index.html` – Gerüst
- `css/app.css` – Design
- `js/data.js` – Übungspool, Neuro-Übungen, Tests und 24-Wochen-Plan
- `js/app.js` – App-Logik
- `sw.js` – Offline-Modus. **Bei jeder Änderung `CACHE` hochzählen** (z. B. `kraft-v2`).
- `manifest.webmanifest`, `icons/` – Installation als App

Neue Übung im Pool: in `js/data.js` einen Eintrag in `POOL` ergänzen.

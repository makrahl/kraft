# Kraft

Trainingslogbuch fürs Handy: Übungen als Kacheln, Gewicht und Wiederholungen pro Session, Verlauf mit Diagramm, Trainings mit Vorlagen und ein Neuro-Protokoll nach Lars Lienhard.

**App:** https://makrahl.github.io/kraft/

## Installieren (Android)

1. Den Link oben in **Chrome** öffnen.
2. Unten erscheint „Als App installieren“ (oder Menü ⋮ → *App installieren* / *Zum Startbildschirm hinzufügen*).
3. Kraft startet danach wie eine normale App, auch offline im Gym.

## Daten

Alle Daten liegen **nur auf dem eigenen Handy** (localStorage). Jeder sieht nur seine eigenen Werte.
Über das Regler-Symbol oben rechts → **Backup speichern/teilen** und **Backup laden** (z. B. bei Handywechsel).

## Aufbau

- `index.html` – Gerüst
- `css/app.css` – Design
- `js/data.js` – Übungspool, Neuro-Übungen, Tests und 24-Wochen-Plan (aus „Trainingsplan Neuroathletik“)
- `js/app.js` – App-Logik
- `sw.js` – Offline-Modus. **Bei jeder Änderung `CACHE` hochzählen** (z. B. `kraft-v2`).
- `manifest.webmanifest`, `icons/` – Installation als App

Neue Übung im Pool: in `js/data.js` einen Eintrag in `POOL` ergänzen.

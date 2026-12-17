# YouTube Shorts Unloop

<img src="icons/icon-128.png" alt="Icon" width="96" height="96">

Eine kleine Firefox-Erweiterung, die YouTube Shorts am Ende anhält, statt sie automatisch zu wiederholen. Einfach installieren und vergessen – kein Toolbar-Button, keine Einstellungen, keine Berechtigungen außer Zugriff auf YouTube.

## Funktionen

- Stoppt das aktive Shorts-Video am Ende und hält das letzte Bild fest
- findet gezielt den sichtbaren Shorts-Player (nicht den versteckten normalen YouTube-Player)
- fängt ab, dass YouTube `loop` selbst wieder aktiviert oder vorzeitig an den Anfang springt
- blockiert automatische Replay-Versuche, manuelles erneutes Abspielen bleibt per Klick/Taste möglich
- funktioniert auch beim Wechsel zum nächsten/vorherigen Short

## Installation

### Regulär über AMO

Installation über [addons.mozilla.org](https://addons.mozilla.org/de/firefox/addon/youtube-shorts-unloop-stoppen/). Die erste Version wurde gerade eingereicht und erscheint dort nach der Prüfung durch Mozilla.

### Temporär (Entwicklung)

1. In Firefox `about:debugging#/runtime/this-firefox` öffnen.
2. Auf **Temporäres Add-on laden…** klicken.
3. Die Datei `manifest.json` aus diesem Ordner auswählen.

Die temporäre Installation bleibt nur bis zum Beenden von Firefox aktiv.

## Datenschutz

Die Erweiterung:

- sammelt keine Daten
- sendet keine Netzwerkanfragen
- nutzt keinen Speicher (`storage`) und keine Hintergrundseite
- läuft ausschließlich auf `youtube.com` bzw. `www.youtube.com`

## Entwicklung

Projektstruktur:

```
manifest.json   Firefox-Metadaten (Manifest V3)
content.js      gesamte Logik (findet den Shorts-Player, stoppt am Ende)
icons/          Add-on-Icons (16–256 px)
LICENSE         MIT-Lizenz
```

Lokal prüfen:

```bash
npx web-ext lint --source-dir .
```

Paket für AMO bauen:

```bash
npx web-ext build --source-dir . --overwrite-dest
```

## Hinweis

YouTube ändert seine Oberfläche gelegentlich. Falls die Erweiterung nach einem Update nicht mehr greift, muss eventuell die Video-Erkennung in `content.js` angepasst werden.

## Lizenz

[MIT](LICENSE)

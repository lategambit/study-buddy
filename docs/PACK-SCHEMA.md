# Study Buddy — Pack-Schema

Diese Datei beschreibt **vollständig und ohne weiteren Kontext**, wie ein
Inhalts-Pack für die Lern-App **Study Buddy** aufgebaut sein muss. Du
kannst sie auch einem KI-Assistenten geben, der Packs für dich schreiben soll.
Prüfe solche Packs fachlich, bevor du damit lernst. Ein Pack ist **eine einzelne `.json`-Datei**, die in der App unter
**Mehr → Inhalte importieren** geladen (oder per Teilen-Menü „an Study Buddy"
geschickt) wird — ohne neues Deployment.

Es gibt **zwei Pack-Typen**:

1. **Fach-Pack** — Karteikarten, Quiz und einen geführten Lernpfad für ein
   Schulfach (bestehend oder neu).
2. **Buch-Pack** — ein Sachbuch als visuelle Karten-Lessons.

Der Typ wird automatisch erkannt: Hat das JSON ein Feld `"subject"` **und
mindestens eines von** `topics`/`flashcards`/`quiz`/`path`/`drills`, ist es
ein Fach-Pack; hat es `"slug"` + `"lessons"`, ist es ein Buch-Pack. Ein
Fach-Pack ganz ohne Inhalts-Felder wird **nicht** erkannt und abgelehnt.

> **Wichtig:** Die App validiert das Pack beim Import. Schlägt die Validierung
> fehl, wird **gar nichts** importiert und der Fehler menschenlesbar angezeigt.
> Halte dich exakt an die Pflichtfelder und Regeln unten.

---

## Allgemeine Inhalts- & Sprachregeln (gelten für ALLE Texte)

- **Niveau:** an Klasse und Lehrplan der Lernenden anpassen. Die mitgelieferten
  Inhalte liegen etwa auf dem Stand der Mittelstufe.
- Klare, einfache Sprache, **duzen**, kurze Sätze. Kein Behördendeutsch, aber
  auch keine künstliche Jugendsprache. Fachbegriffe korrekt einführen und nutzen.
- **Eine Sache pro Karteikarte.** Rückseite max. ~3 Sätze. Eselsbrücken nutzen
  (kurze Merksätze).
- Quiz-Erklärungen enthalten den **vollständigen Lösungsweg**, verständlich
  ohne Lehrer.
- **Formeln als sauberes Unicode**: `x²`, `H₂O`, `√`, `−` (echtes Minus),
  `·` (Malpunkt), `≈`, `≤`. **Kein LaTeX/KaTeX.**
- Keine Verweise auf interne Notizen, Dateinamen oder Quellen.
- **Englisch-Fächer:** Inhalte auf Englisch; Grammatik-Erklärungen dürfen
  Deutsch beimischen, wo es klarer ist.
- Mathe: Real-World-Analogie → Konzept → Formel (mit Legende) →
  durchgerechnetes Beispiel.

---

## 1) FACH-PACK

### 1.1 Top-Level-Felder

| Feld | Typ | Pflicht | Bedeutung |
|---|---|---|---|
| `subject` | string | **ja** | Eindeutige Fach-ID, **nur `a-z`, `0-9`, `-`** (z. B. `"chemie"`, `"geografie"`). Bestehende ID → Inhalte werden **angehängt**. Neue ID → neues, aktives Fach im Lern-Tab. |
| `name` | string | **ja** | Anzeigename (z. B. `"Geographie"`). |
| `emoji` | string | **ja** | Ein Emoji als Fach-Symbol (z. B. `"🌍"`). |
| `hasSchulaufgaben` | boolean | nein | Hat das Fach Klassenarbeiten (Schulaufgaben)? (default `false`) |
| `topics` | Topic[] | nein* | Themen-Liste. *Pflicht, wenn neue Themen referenziert werden. |
| `flashcards` | Flashcard[] | nein | Karteikarten (Leitner). |
| `quiz` | QuizQuestion[] | nein | Quiz-Aufgaben (adaptiv). |
| `path` | Path | nein | Geführter Lernpfad (Units → Lessons). |
| `drills` | DrillTask[] | nein | Übungsaufgaben auf Papier (siehe 1.6). |

> Ein Pack darf **partiell** sein (z. B. nur `quiz`, oder nur eine neue
> `path`-Unit) — aber **mindestens eines** von `topics`/`flashcards`/`quiz`/
> `path`/`drills` muss vorhanden sein, sonst wird der Pack-Typ nicht erkannt.
> Mindestmengen gelten **nicht** für Importe.
>
> **IDs:** Alle `id`-Felder (Topics, Karten, Quiz, Units, Lessons) bestehen
> **nur aus Buchstaben, Zahlen und `.` `_` `-`** — kein Leerzeichen, kein `#`,
> kein `:`. Sie müssen **innerhalb des Packs eindeutig** sein. Kollidiert eine
> ID beim Anhängen an ein bestehendes Fach, hängt die App automatisch
> `~imp<token>` an (bei Karten, Quiz und Übungsaufgaben auch bei Kollisionen mit anderen Fächern) — du musst dich darum nicht kümmern, solltest aber
> sprechende, fach-eigene IDs vergeben (z. B. `geo-c1`, `geo-q1`).

### 1.2 `topics`

```json
{
  "id": "vulkane",
  "name": "Vulkane & Platten"
}
```

Karteikarten, Quiz-Aufgaben und Pfad-Lessons verweisen über `"topic"` auf eine
Topic-`id`. Beim **Anhängen an ein bestehendes Fach** darf `topic` auch auf ein
**bereits vorhandenes** Thema des Fachs zeigen (dann muss es nicht erneut in
`topics` stehen).

### 1.3 `flashcards`

Zwei Typen:

**classic**
```json
{
  "id": "geo-c1",
  "topic": "vulkane",
  "type": "classic",
  "front": "Was ist der Unterschied zwischen Magma und Lava?",
  "back": "Magma ist Gesteinsschmelze unter der Erde. Lava ist ausgetretenes Magma an der Oberfläche."
}
```
- Pflicht: `id`, `topic`, `type:"classic"`, `front`, `back`. Optional: `hint`.

**cloze** (Lückentext — effektiver, gern bevorzugen)
```json
{
  "id": "geo-c2",
  "topic": "vulkane",
  "type": "cloze",
  "cloze": "Taucht eine Platte unter eine andere ab, nennt man das {{Subduktion}}.",
  "hint": "Fachwort mit S"
}
```
- Pflicht: `id`, `topic`, `type:"cloze"`, `cloze` (muss **mindestens eine
  `{{Lücke}}`** enthalten). Optional: `back` (Zusatz-Erklärung), `hint`.
- Mehrere Lücken sind erlaubt: `"… {{−2}} … {{+1}} …"`.

### 1.4 `quiz`

Gemeinsame Pflichtfelder: `id`, `topic`, `type`, `difficulty` (**1, 2 oder 3**),
`question`, `explanation` (voller Lösungsweg). Optional: `tips` (string[],
gestufte Tipps).

**choice** (Multiple Choice)
```json
{
  "id": "geo-q1",
  "topic": "vulkane",
  "type": "choice",
  "difficulty": 1,
  "question": "Was passiert am Mittelatlantischen Rücken?",
  "options": [
    "Platten driften auseinander",
    "Eine Platte taucht unter einen Kontinent ab",
    "Zwei Kontinente stoßen zusammen",
    "Die Platten stehen still"
  ],
  "answer": 0,
  "explanation": "Am Rücken entfernen sich die Platten voneinander. Magma steigt auf und bildet neuen Meeresboden."
}
```
- `options`: **mindestens 2**. `answer`: **0-basierter Index** in `options`.
- Setze die **richtige Antwort immer auf Index 0** — die App mischt die
  Optionen beim Anzeigen automatisch.

**number** (Zahlen-Eingabe mit Toleranz)
```json
{
  "id": "geo-q2",
  "topic": "vulkane",
  "type": "number",
  "difficulty": 2,
  "question": "Eine Platte bewegt sich gleichmäßig 4 cm pro Jahr. Wie viele Kilometer sind das in 2,5 Millionen Jahren? Gib eine ganze Zahl in km an.",
  "answer": 100,
  "tolerance": 0,
  "explanation": "4 cm · 2 500 000 = 10 000 000 cm. 1 km = 100 000 cm. 10 000 000 : 100 000 = 100 km."
}
```
- `answer`: **Zahl**. `tolerance`: erlaubte absolute Abweichung (optional, default 0).

**selfcheck** (auf Papier lösen, Musterlösung aufdecken)
```json
{
  "id": "geo-q3",
  "topic": "vulkane",
  "type": "selfcheck",
  "difficulty": 2,
  "question": "Erkläre in zwei Sätzen, warum Schichtvulkane oft explosiv ausbrechen.",
  "answer": "Ihr Magma ist zäh und gasreich. Die Gase entweichen schwer, Druck baut sich auf und entlädt sich explosiv.",
  "explanation": "Zähe Schmelze hält Gasblasen fest. Steigt das Magma auf, dehnt sich das Gas aus und reißt die Schmelze auseinander."
}
```
- `answer`: **string** (Kurz-Musterlösung). `explanation`: ausführlicher.

### 1.5 `path` (Lernpfad) — geführte Lektionen

Aufbau: `path.units[].lessons[].cards[]`.

```json
"path": {
  "units": [
    { "id": "u1", "title": "Bewegte Erde",
      "lessons": [
        { "id": "u1l1", "title": "Platten und Vulkane", "topic": "vulkane",
          "cards": [ /* 15–25 Lesson-Karten, siehe unten */ ] }
      ] }
  ]
}
```

- `unit`: `{ id, title, lessons[] }`.
- `lesson`: `{ id, title, topic, cards[] }`. `topic` zeigt auf eine Topic-`id`
  des Fachs (existierend oder neu) — der Abschluss-Button „Karten/Aufgaben zu
  diesem Thema üben" filtert darauf.
- **`cards`: 15–25 Stück.** Es dürfen **nie mehr als 3 Info-Karten in Folge**
  ohne eine Interaktions-Karte dazwischen stehen (Info = `idea`/`example`/
  `recap`; Interaktion = `binary`/`quiz`/`fillgap`).

#### Lesson-Dramaturgie (empfohlen)

1. **Hook** (1–2 Karten): Alltagsbezug / überraschende Frage
   („Warum gibt es auf Island so viele Vulkane?“).
2. **Konzept** (4–8 Karten): die Idee in kleinsten Schritten, eine Aussage pro
   Karte; `visual` einsetzen, wo ein Diagramm mehr sagt als Text.
3. **Eingebettete Checks**: nach max. 3 Info-Karten eine `binary`/`fillgap`/
   `quiz`-Karte.
4. **Durchgerechnetes Beispiel** (3–5 Karten): ein Beispiel Schritt für Schritt
   über mehrere Karten, mit einer Check-Karte mittendrin
   („Was kommt als nächster Schritt?").
5. **Recap** (1 Karte): 3 Merk-Punkte, ggf. Eselsbrücke.

#### Lesson-Kartentypen

| `type` | Pflichtfelder | Optional |
|---|---|---|
| `idea` | `text` | `visual`, `icon` |
| `example` | `text` | `visual`, `icon` |
| `binary` | `question`, `options` (**genau 2**), `answer` (**0 oder 1**), `explanation` | `icon` |
| `quiz` | `question`, `options` (**≥2**), `answer` (Index), `explanation` | — |
| `fillgap` | `text` (mit `___` als Lücke), `chips` (**≥2**), `answer` (Index in `chips`) | — |
| `recap` | `points` (string[], ≥1) | — |

**Interaktive Karten** (erst tun, dann erklären — bevorzugt einsetzen statt nur ankreuzen):

| `type` | Pflichtfelder | Optional |
|---|---|---|
| `sort` | `prompt`, `items` (string[], **in korrekter Reihenfolge**, ≥2), `explanation` | `icon` |
| `classify` | `prompt`, `buckets` (2–3 Texte), `items` (`[{text, bucket}]`, bucket = Korb-Index), `explanation` | `icon` |
| `steps` | `intro`, `steps` (`[{prompt, options ≥2, answer, hint?, explanation?}]`) | `outro`, `icon` |
| `predict` | `question`, `options` (≥2), `answer` (Index), `reveal` | `visual`, `icon` |
| `manipulate` | `prompt`, `visual` (interaktive ID, s. 3.), `min`, `max`, `step`, `start`, `target` (`{min,max}`), `explanation` | `liveLabel` (`{v}` = Wert), `icon` |

- `sort`: `items` werden in der App gemischt angezeigt; richtig = Tipp-Reihenfolge entspricht der Vorgabe.
- `classify`/`steps`/`manipulate` geben Sofort-Feedback; Erklärung erscheint erst nach dem eigenen Versuch.
- `icon`: ein Emoji (Akzent oben auf der Karte).
- `visual`: ID einer **vorhandenen** Grafik (siehe 3.). Neue SVGs lassen sich
  per Import **nicht** hinzufügen — `visual` weglassen, wenn keine passt.
- Karten-Text knapp halten (Faustregel ≤ 40 Wörter).

### 1.6 `drills` — Übungsaufgaben auf Papier

Übungsaufgaben werden in der App gestellt, aber **auf Papier** gerechnet,
geschrieben oder laut gesprochen. Flow in der App: Aufgabe lesen →
„Hab ich gemacht" → Lösungsweg erscheint → Selbstbewertung
Richtig/Teilweise/Falsch (Teilweise + Falsch wandern ins Fehler-Deck).

```json
{
  "id": "geo-d1",
  "topic": "vulkane",
  "title": "Wie lange dauert das Auseinanderdriften?",
  "question": "Zwei Platten entfernen sich gleichmäßig um 1,8 cm pro Jahr voneinander. Nach wie vielen Jahren ist der Abstand um 45 km gewachsen?",
  "steps": [
    "Rechne 45 km in Zentimeter um: 4 500 000 cm.",
    "Teile die Strecke durch den Weg pro Jahr: 4 500 000 : 1,8.",
    "Schreib das Ergebnis mit Einheit und einem Antwortsatz auf."
  ],
  "result": "2 500 000 Jahre",
  "tips": [
    "1 km = 100 000 cm"
  ],
  "difficulty": 2
}
```

| Feld | Typ | Pflicht | Bedeutung |
|---|---|---|---|
| `id` | string | **ja** | eindeutig, gleicher Zeichensatz wie alle IDs |
| `topic` | string | **ja** | Topic-ID (Pack oder Zielfach) — gruppiert die Liste |
| `title` | string | **ja** | kurzer Listen-Titel (z. B. „Vulkantypen vergleichen") |
| `question` | string | **ja** | vollständige Aufgabenstellung (darf Zeilenumbrüche `\n` enthalten) |
| `steps` | string[] | **ja** | Schritt-für-Schritt-Lösungsweg, ein Schritt pro Eintrag, ≥1 |
| `result` | string | nein | kompaktes Endergebnis |
| `tips` | string[] | nein | gestufte Tipps vor dem Lösen |
| `difficulty` | 1\|2\|3 | nein | Schwierigkeit |

Regeln: Der Lösungsweg muss **ohne Lehrer nachvollziehbar** sein (jeder
Rechenschritt einzeln, keine Sprünge). Bei Schreib-/Sprech-Aufgaben sind die
`steps` die Muster-Gliederung bzw. Musterlösung in Stichpunkten.

---

## 2) BUCH-PACK

Ein Sachbuch als durchwischbare Karten-Lessons.

| Feld | Typ | Pflicht | Bedeutung |
|---|---|---|---|
| `slug` | string | **ja** | Eindeutige ID, **nur `a-z`, `0-9`, `-`** (z. B. `"mein-buch"`), nicht mit `pfad-` am Anfang. |
| `title` | string | **ja** | Buchtitel. |
| `author` | string | **ja** | Autor:in. |
| `accentColor` | string | **ja** | Hex-Farbe (z. B. `"#0ea5e9"`). |
| `tagline` | string | **ja** | Ein Satz, worum es geht. |
| `kind` | string | nein | `"book"` (default). |
| `lessons` | Lesson[] | **ja** | Mindestens eine Lesson. |

`lesson`: `{ id, title, cards[] }`. **Karten 12–20 pro Lesson** (Empfehlung;
keine harte Grenze). Kartentypen wie oben **plus** `cta`:

| `type` | Pflichtfelder |
|---|---|
| `cta` | `text`, `label`, `to` (App-Route, z. B. `"/lernen"`) |

- Inhalte **in eigenen Worten** (Ideen zusammenfassen). Keine
  Originalpassagen abschreiben (Urheberrecht).
- Bei Slug-Kollision mit einem vorhandenen Buch wird der Import als eigene
  Kopie hinzugefügt (oder ein früherer Import ersetzt — fragt die App).

---

## 3) Verfügbare `visual`-IDs

Nur diese vorhandenen Grafiken können per `"visual": "<id>"` referenziert werden:

`forgetting-curve`, `leitner-boxes`, `parabel-scheitel`, `parabel-nullstellen`,
`pythagoras-squares`, `sekante`, `sohcahtoa-dreieck`, `einheitskreis`,
`sinussatz-dreieck`, `redox-transfer`, `epa-geometrien`, `dipol-vergleich`,
`london-dispersion`, `h-bruecke`, `peel-bloecke`, `argument-bausteine`,
`eroerterung-aufbau`.

**Interaktive Visuals** (nur für manipulate-Karten, wert-getrieben):
`dipol-meter` (ΔEN → Dipol), `unit-circle-live` (Winkel → sin/cos),
`imf-thermometer` (Kraft 0/1/2 → Siedepunkt).

Passt keine, lass `visual` weg.

---

## 4) Vollständige Minimal-Beispiele

### 4.1 Fach-Pack (neues Fach, ohne Pfad — minimal & gültig)

```json
{
  "subject": "geografie",
  "name": "Geographie",
  "emoji": "🌍",
  "hasSchulaufgaben": false,
  "topics": [
    {
      "id": "vulkane",
      "name": "Vulkane & Platten"
    }
  ],
  "flashcards": [
    {
      "id": "geo-c1",
      "topic": "vulkane",
      "type": "classic",
      "front": "Was ist der Unterschied zwischen Magma und Lava?",
      "back": "Magma ist Gesteinsschmelze unter der Erde. Lava ist ausgetretenes Magma an der Oberfläche."
    },
    {
      "id": "geo-c2",
      "topic": "vulkane",
      "type": "cloze",
      "cloze": "Taucht eine Platte unter eine andere ab, nennt man das {{Subduktion}}.",
      "hint": "Fachwort mit S"
    },
    {
      "id": "geo-c3",
      "topic": "vulkane",
      "type": "cloze",
      "cloze": "Dünnflüssige Lava baut flache {{Schildvulkane}}."
    }
  ],
  "quiz": [
    {
      "id": "geo-q1",
      "topic": "vulkane",
      "type": "choice",
      "difficulty": 1,
      "question": "Was passiert am Mittelatlantischen Rücken?",
      "options": [
        "Platten driften auseinander",
        "Eine Platte taucht unter einen Kontinent ab",
        "Zwei Kontinente stoßen zusammen",
        "Die Platten stehen still"
      ],
      "answer": 0,
      "explanation": "Am Rücken entfernen sich die Platten voneinander. Magma steigt auf und bildet neuen Meeresboden."
    },
    {
      "id": "geo-q2",
      "topic": "vulkane",
      "type": "number",
      "difficulty": 2,
      "question": "Eine Platte bewegt sich gleichmäßig 4 cm pro Jahr. Wie viele Kilometer sind das in 2,5 Millionen Jahren? Gib eine ganze Zahl in km an.",
      "answer": 100,
      "tolerance": 0,
      "explanation": "4 cm · 2 500 000 = 10 000 000 cm. 1 km = 100 000 cm. 10 000 000 : 100 000 = 100 km."
    }
  ]
}
```

### 4.2 Fach-Pack mit einer Lernpfad-Lesson (Kartentypen + Dramaturgie)

Lesson hier mit 15 Karten; Check-Karten nie mehr als 3 Info-Karten auseinander.

```json
{
  "subject": "geografie",
  "name": "Geographie",
  "emoji": "🌍",
  "topics": [
    {
      "id": "vulkane",
      "name": "Vulkane & Platten"
    }
  ],
  "path": {
    "units": [
      {
        "id": "u1",
        "title": "Bewegte Erde",
        "lessons": [
          {
            "id": "u1l1",
            "title": "Platten und Vulkane",
            "topic": "vulkane",
            "cards": [
              {
                "type": "predict",
                "question": "Warum gibt es auf Island so viele Vulkane?",
                "options": [
                  "Dort driften zwei Platten auseinander",
                  "Dort ist es besonders kalt",
                  "Dort ist das Meer besonders tief"
                ],
                "answer": 0,
                "reveal": "Island liegt auf dem Mittelatlantischen Rücken. Dort entfernen sich Platten, und Magma steigt auf. Zusätzlich liegt ein Hotspot darunter."
              },
              {
                "type": "idea",
                "text": "Die äußere feste Hülle der Erde heißt Lithosphäre. Sie ist in Platten zerteilt, die sich langsam bewegen.",
                "icon": "🌍"
              },
              {
                "type": "idea",
                "text": "Die Platten wandern nur wenige Zentimeter pro Jahr. Über Millionen Jahre werden daraus große Strecken.",
                "icon": "🐌"
              },
              {
                "type": "binary",
                "question": "Wie heißt geschmolzenes Gestein, solange es noch unter der Erdoberfläche ist?",
                "options": [
                  "Magma",
                  "Lava"
                ],
                "answer": 0,
                "explanation": "Unter der Erde heißt es Magma. Tritt es aus, spricht man von Lava."
              },
              {
                "type": "idea",
                "text": "An Plattengrenzen gibt es drei Bewegungen: auseinander, aufeinander zu oder seitlich aneinander vorbei.",
                "icon": "↔️"
              },
              {
                "type": "classify",
                "prompt": "Welche Bewegung passt?",
                "buckets": [
                  "Auseinander",
                  "Aufeinander zu",
                  "Aneinander vorbei"
                ],
                "items": [
                  {
                    "text": "Mittelatlantischer Rücken",
                    "bucket": 0
                  },
                  {
                    "text": "Anden",
                    "bucket": 1
                  },
                  {
                    "text": "San-Andreas-Verwerfung",
                    "bucket": 2
                  },
                  {
                    "text": "Himalaya",
                    "bucket": 1
                  }
                ],
                "explanation": "Rücken: Platten trennen sich. Anden und Himalaya: Platten stoßen zusammen. San Andreas: Sie gleiten vorbei."
              },
              {
                "type": "idea",
                "text": "Trifft eine ozeanische Platte auf eine kontinentale, taucht die schwerere ozeanische ab. Das heißt Subduktion.",
                "icon": "⬇️"
              },
              {
                "type": "sort",
                "prompt": "Wie entsteht ein Vulkan an einer Subduktionszone?",
                "items": [
                  "Ozeanische Platte taucht ab",
                  "In der Tiefe wird Wasser aus der Platte frei",
                  "Gestein darüber schmilzt teilweise",
                  "Magma steigt auf",
                  "Ein Vulkan bricht aus"
                ],
                "explanation": "Das Wasser senkt die Schmelztemperatur des Gesteins darüber. So entsteht Magma."
              },
              {
                "type": "quiz",
                "question": "Wo sind trotz starker Erdbeben kaum Vulkane zu erwarten?",
                "options": [
                  "Wo Platten seitlich aneinander vorbeigleiten",
                  "Wo eine Platte abtaucht",
                  "Wo Platten auseinanderdriften"
                ],
                "answer": 0,
                "explanation": "Beim seitlichen Vorbeigleiten entsteht normalerweise kaum Magma."
              },
              {
                "type": "idea",
                "text": "Dünnflüssige Lava fließt weit und baut flache Schildvulkane. Zähe Lava und lockeres Material bauen steile Schichtvulkane.",
                "icon": "🌋"
              },
              {
                "type": "classify",
                "prompt": "Schildvulkan oder Schichtvulkan?",
                "buckets": [
                  "Schildvulkan",
                  "Schichtvulkan"
                ],
                "items": [
                  {
                    "text": "Flache, breite Form",
                    "bucket": 0
                  },
                  {
                    "text": "Steiler Kegel",
                    "bucket": 1
                  },
                  {
                    "text": "Oft explosive Ausbrüche",
                    "bucket": 1
                  },
                  {
                    "text": "Mauna Loa auf Hawaii",
                    "bucket": 0
                  }
                ],
                "explanation": "Zähes, gasreiches Magma staut Druck auf. Dünnflüssiges lässt Gase leichter entweichen."
              },
              {
                "type": "example",
                "text": "Eine Platte schafft 3 cm pro Jahr. In 1 Million Jahren sind das 3 000 000 cm, also 30 km.",
                "icon": "📏"
              },
              {
                "type": "quiz",
                "question": "Hawaii liegt mitten auf der Pazifischen Platte. Wie erklärt man die Vulkane dort?",
                "options": [
                  "Durch einen Hotspot",
                  "Durch eine Subduktionszone",
                  "Durch eine Grenze mit seitlicher Bewegung"
                ],
                "answer": 0,
                "explanation": "Ein Hotspot ist eine ortsfeste Stelle mit Aufschmelzung tief unter der Platte. Die Platte wandert darüber hinweg."
              },
              {
                "type": "fillgap",
                "text": "Das Abtauchen einer Platte unter eine andere heißt ___.",
                "chips": [
                  "Subduktion",
                  "Erosion",
                  "Kondensation"
                ],
                "answer": 0
              },
              {
                "type": "recap",
                "points": [
                  "Die Lithosphäre besteht aus beweglichen Platten.",
                  "Vulkane häufen sich an vielen Plattengrenzen und über Hotspots.",
                  "Dünnflüssig baut flach, zäh baut steil."
                ]
              }
            ]
          }
        ]
      }
    ]
  }
}
```

### 4.3 Buch-Pack (minimal & gültig)

```json
{
  "slug": "beispiel-heft-ordnen",
  "title": "Ordnung im Heft",
  "author": "Study Buddy",
  "accentColor": "#0ea5e9",
  "tagline": "So findest du alles wieder.",
  "kind": "book",
  "lessons": [
    {
      "id": "l1",
      "title": "Seiten, die du wiederfindest",
      "cards": [
        {
          "type": "binary",
          "question": "Du suchst den Eintrag von letzter Woche. Was hilft mehr?",
          "options": [
            "Jede Seite hat Datum und Überschrift",
            "Alles steht fortlaufend ohne Titel"
          ],
          "answer": 0,
          "explanation": "Mit Datum und Überschrift findest du Seiten schnell."
        },
        {
          "type": "idea",
          "text": "Beginne jeden Eintrag gleich: Datum, Überschrift, dann der Inhalt. Lass etwas Platz für Nachträge.",
          "icon": "📓"
        },
        {
          "type": "sort",
          "prompt": "Ordne den Aufbau einer Heftseite.",
          "items": [
            "Datum und Überschrift",
            "Inhalt",
            "Kurzer Merksatz"
          ],
          "explanation": "Oben findest du die Orientierung, unten das Wichtigste in Kürze."
        },
        {
          "type": "classify",
          "prompt": "Wohin gehört das?",
          "buckets": [
            "Ins Heft",
            "Nicht ins Heft"
          ],
          "items": [
            {
              "text": "Eigene Skizze zum Thema",
              "bucket": 0
            },
            {
              "text": "Alter Kassenzettel",
              "bucket": 1
            },
            {
              "text": "Berichtigte Hausaufgabe",
              "bucket": 0
            },
            {
              "text": "Kaugummipapier",
              "bucket": 1
            }
          ],
          "explanation": "Ins Heft kommt, was du zum Lernen wieder brauchst."
        },
        {
          "type": "recap",
          "points": [
            "Jeder Eintrag bekommt Datum und Überschrift.",
            "Lass Platz für Nachträge.",
            "Ein Merksatz fasst die Seite zusammen."
          ]
        }
      ]
    }
  ]
}
```

---

## 5) Checkliste vor der Ausgabe

- [ ] Gültiges JSON (kein Komma zu viel, alle Strings in `"`).
- [ ] Fach-Pack: `subject`/`name`/`emoji` gesetzt **und mindestens eines von**
      `topics`/`flashcards`/`quiz`/`path`/`drills` vorhanden; alle `topic`-Verweise
      zeigen auf ein Thema (im Pack oder im Zielfach).
- [ ] `subject`/`slug` nur `a-z`, `0-9`, `-`; alle `id` nur Buchstaben/Zahlen
      und `.` `_` `-`.
- [ ] Alle `id` innerhalb des Packs eindeutig.
- [ ] Quiz: `difficulty` ∈ {1,2,3}; `choice.answer` zeigt auf eine Option
      (richtige Antwort auf Index 0); `number.answer` ist eine Zahl;
      `selfcheck.answer` ist Text.
- [ ] Cloze enthält `{{…}}`; Fillgap-Text enthält `___`.
- [ ] Pfad-Lessons: 15–25 Karten, nie >3 Info-Karten in Folge ohne Check.
- [ ] `visual` nur mit einer ID aus Abschnitt 3.
- [ ] Sprache klar, Niveau passend, fachlich geprüft.

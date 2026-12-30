import type { BookPack } from './types'

// Lern-Guide: technisch ein Buch-Pack. Jede Lektion endet mit einer 'cta'-Karte,
// die in das passende App-Feature verlinkt.

export const lernGuide: BookPack = {
  "slug": "lern-guide",
  "title": "So lernst du mit Plan",
  "author": "Study Buddy",
  "accentColor": "#6366f1",
  "tagline": "Weniger durchlesen, mehr behalten: abfragen, wiederholen, planen.",
  "kind": "guide",
  "lessons": [
    {
      "id": "g1",
      "title": "Frag dich selbst ab",
      "cards": [
        {
          "type": "binary",
          "question": "Du hast eine halbe Stunde für Bio. Was bringt mehr für die Arbeit?",
          "options": [
            "Den Hefteintrag dreimal lesen",
            "Einmal lesen, dann ohne Heft abfragen"
          ],
          "answer": 1,
          "explanation": "Beim Abfragen holst du Wissen aus dem Kopf. Genau das musst du auch in der Arbeit tun."
        },
        {
          "type": "idea",
          "text": "Beim Lesen wirkt alles bekannt. Bekannt heißt aber noch nicht, dass du es ohne Heft sagen kannst.",
          "icon": "👀"
        },
        {
          "type": "idea",
          "text": "Selbst abfragen heißt: Heft zu, Frage stellen, Antwort aus dem Kopf holen, dann vergleichen.",
          "icon": "❓"
        },
        {
          "type": "example",
          "text": "Aus der Überschrift „Aufgaben der Wurzel“ machst du die Frage: „Wozu braucht eine Pflanze ihre Wurzel?“ Dann antwortest du laut.",
          "icon": "🌱"
        },
        {
          "type": "sort",
          "prompt": "Bring die Schritte beim Abfragen in die richtige Reihenfolge.",
          "items": [
            "Heft zuklappen und Frage stellen",
            "Aus dem Kopf antworten",
            "Mit dem Heft vergleichen",
            "Lücken später noch einmal abfragen"
          ],
          "explanation": "Erst selbst versuchen, dann nachsehen. So merkst du, was wirklich sitzt."
        },
        {
          "type": "quiz",
          "question": "Dir fällt eine Antwort nicht ein. Was machst du zuerst?",
          "options": [
            "Kurz weiter überlegen, dann nachsehen",
            "Sofort nachsehen",
            "Die Frage für immer streichen"
          ],
          "answer": 0,
          "explanation": "Der Versuch lohnt sich, auch wenn er nicht klappt. Danach merkst du dir die Lösung meist besser."
        },
        {
          "type": "classify",
          "prompt": "Abfragen oder nur ansehen?",
          "buckets": [
            "Selbst abfragen",
            "Nur ansehen"
          ],
          "items": [
            {
              "text": "Mindmap aus dem Kopf zeichnen",
              "bucket": 0
            },
            {
              "text": "Markierte Sätze noch einmal lesen",
              "bucket": 1
            },
            {
              "text": "Jemandem das Thema ohne Heft erklären",
              "bucket": 0
            },
            {
              "text": "Ein Lernvideo nebenbei laufen lassen",
              "bucket": 1
            }
          ],
          "explanation": "Abfragen heißt: Du erzeugst die Antwort selbst."
        },
        {
          "type": "binary",
          "question": "Beim Abfragen machst du viele Fehler. Was heißt das?",
          "options": [
            "Die Methode klappt bei mir nicht",
            "Ich sehe jetzt, was ich noch üben muss"
          ],
          "answer": 1,
          "explanation": "Fehler beim Üben zeigen dir die Lücken, solange noch Zeit ist."
        },
        {
          "type": "fillgap",
          "text": "Erst antworten, dann ___.",
          "chips": [
            "vergleichen",
            "abschreiben",
            "vergessen"
          ],
          "answer": 0
        },
        {
          "type": "recap",
          "points": [
            "Lesen allein täuscht leicht Sicherheit vor.",
            "Heft zu, Frage stellen, aus dem Kopf antworten.",
            "Vergleiche und übe die Lücken noch einmal."
          ]
        },
        {
          "type": "cta",
          "icon": "🎯",
          "text": "Probier es gleich aus: Beantworte ein paar Fragen, ohne vorher nachzulesen.",
          "label": "Jetzt abfragen",
          "to": "/lernen"
        }
      ]
    },
    {
      "id": "g2",
      "title": "Wiederholen mit Abstand",
      "cards": [
        {
          "type": "predict",
          "question": "Du lernst Vokabeln an einem Abend und schaust sie danach nie wieder an. Was passiert?",
          "options": [
            "Vieles verblasst mit der Zeit",
            "Alles bleibt für immer",
            "Nach einer Woche kannst du sie besser"
          ],
          "answer": 0,
          "reveal": "Ohne Wiederholung geht vieles verloren, gerade am Anfang. Das ist normal."
        },
        {
          "type": "idea",
          "text": "Jede Wiederholung durch Abfragen frischt dein Wissen auf. Danach verblasst es meist langsamer.",
          "visual": "forgetting-curve"
        },
        {
          "type": "idea",
          "text": "Verteile dein Üben auf mehrere Tage. Das hält länger als dieselbe Zeit an einem einzigen Abend.",
          "icon": "📅"
        },
        {
          "type": "binary",
          "question": "Was ist der bessere Plan für neue Vokabeln?",
          "options": [
            "Viermal kurz an verschiedenen Tagen",
            "Einmal lang am Abend davor"
          ],
          "answer": 0,
          "explanation": "Abstände zwischen den Runden helfen beim Behalten."
        },
        {
          "type": "example",
          "text": "Die Leitner-Methode nutzt Karteikarten in fünf Fächern. Neue Karten starten in Fach 1. Höhere Fächer übst du seltener.",
          "visual": "leitner-boxes"
        },
        {
          "type": "quiz",
          "question": "Du beantwortest eine Karte aus Fach 2 richtig. Wohin kommt sie?",
          "options": [
            "In Fach 3",
            "In Fach 1",
            "Sie bleibt für immer weg"
          ],
          "answer": 0,
          "explanation": "Richtig beantwortet heißt: ein Fach weiter. Sie kommt dann seltener dran."
        },
        {
          "type": "quiz",
          "question": "Eine Karte aus Fach 4 kannst du nicht. Wohin kommt sie beim klassischen Leitner-Prinzip?",
          "options": [
            "Zurück in Fach 1",
            "Weiter in Fach 5",
            "In den Müll"
          ],
          "answer": 0,
          "explanation": "Was nicht sitzt, muss wieder oft drankommen."
        },
        {
          "type": "sort",
          "prompt": "Eine Karte läuft durch die Kästen. Ordne ihren Weg.",
          "items": [
            "Neu in Fach 1",
            "Richtig: ab in Fach 2",
            "Richtig: ab in Fach 3",
            "Falsch: zurück in Fach 1"
          ],
          "explanation": "Richtig rückt vor, falsch geht zurück an den Start."
        },
        {
          "type": "classify",
          "prompt": "Wie oft kommt die Karte dran?",
          "buckets": [
            "Oft",
            "Selten"
          ],
          "items": [
            {
              "text": "Karte in Fach 1",
              "bucket": 0
            },
            {
              "text": "Karte in Fach 5",
              "bucket": 1
            },
            {
              "text": "Gerade falsch beantwortet",
              "bucket": 0
            },
            {
              "text": "Mehrmals hintereinander gewusst",
              "bucket": 1
            }
          ],
          "explanation": "Schwere Karten oft, sichere Karten selten."
        },
        {
          "type": "recap",
          "points": [
            "Ohne Wiederholung verblasst vieles.",
            "Mehrere kurze Runden sind besser als eine lange.",
            "Gewusst: ein Fach weiter. Nicht gewusst: zurück zu Fach 1."
          ]
        },
        {
          "type": "cta",
          "icon": "🗂️",
          "text": "Starte eine kurze Runde mit dem, was heute zum Wiederholen dran ist.",
          "label": "Zum Lernen",
          "to": "/lernen"
        }
      ]
    },
    {
      "id": "g3",
      "title": "Selbst rechnen, Themen mischen",
      "cards": [
        {
          "type": "binary",
          "question": "Du liest eine vorgerechnete Lösung und verstehst jede Zeile. Kannst du die Aufgabe jetzt allein?",
          "options": [
            "Sicher, ich habe ja alles verstanden",
            "Das weiß ich erst, wenn ich es selbst versuche"
          ],
          "answer": 1,
          "explanation": "Nachvollziehen ist leichter als selbst machen. Teste dich ohne Vorlage."
        },
        {
          "type": "idea",
          "text": "Lies ein Beispiel genau und frag bei jedem Schritt: Warum? Dann deck es zu und rechne selbst.",
          "icon": "✏️"
        },
        {
          "type": "example",
          "text": "Drei Kinokarten kosten 25,50 €. Eine kostet 25,50 € : 3 = 8,50 €. Sieben Karten kosten 7 · 8,50 € = 59,50 €.",
          "icon": "🎬"
        },
        {
          "type": "steps",
          "intro": "Jetzt du: Vier Flaschen Saft kosten 7,40 €. Was kosten sechs?",
          "steps": [
            {
              "prompt": "Was rechnest du zuerst?",
              "options": [
                "7,40 € : 4",
                "7,40 € · 4",
                "7,40 € : 6"
              ],
              "answer": 0,
              "explanation": "Zuerst den Preis für eine Flasche."
            },
            {
              "prompt": "Was kostet eine Flasche?",
              "options": [
                "1,85 €",
                "1,75 €",
                "2,10 €"
              ],
              "answer": 0,
              "explanation": "7,40 € : 4 = 1,85 €"
            },
            {
              "prompt": "Und sechs Flaschen?",
              "options": [
                "11,10 €",
                "10,50 €",
                "12,60 €"
              ],
              "answer": 0,
              "explanation": "6 · 1,85 € = 11,10 €"
            }
          ],
          "outro": "Selbst gerechnet statt nur gelesen. So übst du richtig."
        },
        {
          "type": "idea",
          "text": "Kommst du nicht weiter, sieh dir nur den nächsten Schritt an. Dann mach wieder allein weiter.",
          "icon": "🪜"
        },
        {
          "type": "idea",
          "text": "Mische ähnliche Aufgabenarten. Dann musst du jedes Mal selbst erkennen, welcher Weg passt.",
          "icon": "🔀"
        },
        {
          "type": "quiz",
          "question": "Welches Übungsblatt trainiert auch das Erkennen der richtigen Methode?",
          "options": [
            "Prozent, Dreisatz und Flächen bunt gemischt",
            "Zwölfmal dieselbe Prozentaufgabe",
            "Nur die Lösungen zu allen Themen"
          ],
          "answer": 0,
          "explanation": "Beim Mischen entscheidest du bei jeder Aufgabe neu."
        },
        {
          "type": "predict",
          "question": "Gemischtes Üben fühlt sich oft anders an als Üben im Block. Wie?",
          "options": [
            "Anstrengender",
            "Viel leichter",
            "Genau gleich"
          ],
          "answer": 0,
          "reveal": "Es ist oft mühsamer und bringt mehr Fehler. Trotzdem lohnt es sich, vor allem bei ähnlichen Aufgaben."
        },
        {
          "type": "sort",
          "prompt": "So arbeitest du mit einem Musterbeispiel. Ordne die Schritte.",
          "items": [
            "Beispiel lesen",
            "Jeden Schritt begründen",
            "Lösung zudecken",
            "Selbst rechnen",
            "Vergleichen und Fehler suchen"
          ],
          "explanation": "Erst verstehen, dann allein versuchen, dann prüfen."
        },
        {
          "type": "recap",
          "points": [
            "Selbst rechnen zeigt, ob du es kannst.",
            "Bei Hängern nur den nächsten Schritt ansehen.",
            "Gemischte Aufgaben trainieren die Wahl des Wegs."
          ]
        },
        {
          "type": "cta",
          "icon": "🧩",
          "text": "Schau dir deine Fehler an und rechne eine Aufgabe noch einmal ganz allein.",
          "label": "Zu meinen Fehlern",
          "to": "/fehler"
        }
      ]
    },
    {
      "id": "g4",
      "title": "Texte verstehen und festhalten",
      "cards": [
        {
          "type": "binary",
          "question": "Du hast eine Seite gelesen und fast alles gelb markiert. Weißt du jetzt, was wichtig ist?",
          "options": [
            "Ja, alles ist ja markiert",
            "Nein, so sticht nichts hervor"
          ],
          "answer": 1,
          "explanation": "Markieren allein heißt noch nicht verstehen. Entscheidend ist, was du danach mit dem Text machst."
        },
        {
          "type": "idea",
          "text": "Verschaff dir zuerst einen Überblick: Überschrift, Zwischentitel, Bilder. Dann weißt du, worum es geht.",
          "icon": "🔭"
        },
        {
          "type": "idea",
          "text": "Stell dir eine Frage an den Text. So liest du gezielt und suchst eine Antwort.",
          "icon": "🔎"
        },
        {
          "type": "idea",
          "text": "Lies einen Abschnitt, deck ihn zu und sag in eigenen Worten, was drinsteht.",
          "icon": "💬"
        },
        {
          "type": "sort",
          "prompt": "Ordne den Weg durch einen Sachtext.",
          "items": [
            "Überblick verschaffen",
            "Frage an den Text stellen",
            "Abschnitt lesen",
            "Zudecken und mit eigenen Worten festhalten",
            "Mit dem Text vergleichen"
          ],
          "explanation": "Erst orientieren, dann lesen, dann selbst formulieren und prüfen."
        },
        {
          "type": "example",
          "text": "Im Text steht: „Regenwürmer lockern den Boden, sodass Wasser besser versickert.“ Deine Worte: „Wo Würmer graben, läuft Regen leichter in die Erde.“",
          "icon": "🪱"
        },
        {
          "type": "quiz",
          "question": "Welche Notiz zeigt am ehesten, dass du den Satz verstanden hast? „Städte entstanden oft an Flüssen, weil man dort Waren leicht befördern konnte.“",
          "options": [
            "Fluss = Transportweg, darum dort oft Städte",
            "Städte entstanden oft an Flüssen, weil man dort Waren",
            "Flüsse sind nass und lang"
          ],
          "answer": 0,
          "explanation": "Die gute Notiz ist kurz, selbst formuliert und nennt den Grund."
        },
        {
          "type": "classify",
          "prompt": "Hilft das beim Verstehen?",
          "buckets": [
            "Aktiv",
            "Eher passiv"
          ],
          "items": [
            {
              "text": "Abschnitt in einem Satz zusammenfassen",
              "bucket": 0
            },
            {
              "text": "Sätze wörtlich abschreiben",
              "bucket": 1
            },
            {
              "text": "Ein eigenes Beispiel suchen",
              "bucket": 0
            },
            {
              "text": "Zeile für Zeile nur überfliegen",
              "bucket": 1
            }
          ],
          "explanation": "Aktiv ist, was dich zum Nachdenken über den Inhalt zwingt."
        },
        {
          "type": "binary",
          "question": "Du kannst einen Abschnitt nicht erklären. Was nun?",
          "options": [
            "Gezielt noch einmal lesen und unklare Wörter klären",
            "Einfach weiterlesen"
          ],
          "answer": 0,
          "explanation": "Die Lücke ist ein Hinweis. Kläre sie, bevor du darauf aufbaust."
        },
        {
          "type": "recap",
          "points": [
            "Erst Überblick, dann mit einer Frage lesen.",
            "Abschnitt zudecken und selbst formulieren.",
            "Unklares klären und vergleichen."
          ]
        },
        {
          "type": "cta",
          "icon": "📚",
          "text": "Nimm dir ein kurzes Kapitel vor und erzähl danach in zwei Sätzen, worum es ging.",
          "label": "Zur Bibliothek",
          "to": "/bibliothek"
        }
      ]
    },
    {
      "id": "g5",
      "title": "Dein Plan vor der Klassenarbeit",
      "cards": [
        {
          "type": "predict",
          "question": "In sechs Tagen schreibst du eine Arbeit. Wann fängst du an?",
          "options": [
            "Heute, mit kleinen Portionen",
            "Am Abend davor",
            "Am Morgen der Arbeit"
          ],
          "answer": 0,
          "reveal": "Wer früh anfängt, kann mehrmals wiederholen und hat Zeit für Fragen."
        },
        {
          "type": "idea",
          "text": "Schreib zuerst auf, was drankommt. Teile den Stoff in kleine Portionen und gib jeder einen Tag.",
          "icon": "📝"
        },
        {
          "type": "example",
          "text": "Tag 1: Überblick und Selbsttest. Tag 2 und 3: Lücken üben. Tag 4: gemischte Aufgaben. Tag 5: kurz wiederholen.",
          "icon": "🗓️"
        },
        {
          "type": "sort",
          "prompt": "Ordne die Vorbereitung.",
          "items": [
            "Stoff aufschreiben",
            "Selbsttest machen",
            "Lücken gezielt üben",
            "Alles gemischt abfragen",
            "Am Vorabend kurz wiederholen"
          ],
          "explanation": "Der frühe Test zeigt dir, wo deine Zeit am meisten bringt."
        },
        {
          "type": "idea",
          "text": "Plane Pausen ein. Steh kurz auf, trink etwas, beweg dich. Danach fällt das Konzentrieren meist wieder leichter.",
          "icon": "☕"
        },
        {
          "type": "binary",
          "question": "Welche Pause erholt eher?",
          "options": [
            "Kurz ans Fenster und strecken",
            "Endlos durch Videos scrollen"
          ],
          "answer": 0,
          "explanation": "Videos ziehen deine Aufmerksamkeit weiter an, und aus kurz wird schnell lang."
        },
        {
          "type": "idea",
          "text": "Schlaf gehört zum Lernen. Im Schlaf festigt dein Gehirn, was du am Tag geübt hast.",
          "icon": "😴"
        },
        {
          "type": "binary",
          "question": "Es ist spät am Abend vor der Arbeit. Was hilft eher?",
          "options": [
            "Die halbe Nacht durchlernen",
            "Kurz wiederholen und schlafen gehen"
          ],
          "answer": 1,
          "explanation": "Müde kannst du dich schlechter konzentrieren und erinnern."
        },
        {
          "type": "classify",
          "prompt": "Gehört das in einen guten Lernplan?",
          "buckets": [
            "Ja",
            "Lieber nicht"
          ],
          "items": [
            {
              "text": "Feste kurze Lernzeiten",
              "bucket": 0
            },
            {
              "text": "Alles auf den letzten Abend schieben",
              "bucket": 1
            },
            {
              "text": "Ein freier Puffer für Unerwartetes",
              "bucket": 0
            },
            {
              "text": "Handy neben dem Heft mit allen Meldungen",
              "bucket": 1
            }
          ],
          "explanation": "Ein guter Plan ist machbar und schützt deine Konzentration."
        },
        {
          "type": "recap",
          "points": [
            "Früh starten und den Stoff aufteilen.",
            "Zuerst testen, dann Lücken üben.",
            "Pausen und genug Schlaf fest einplanen."
          ]
        },
        {
          "type": "cta",
          "icon": "🗓️",
          "text": "Trag deine nächste Arbeit ein, damit du rückwärts planen kannst.",
          "label": "Termin eintragen",
          "to": "/mehr/termine"
        }
      ]
    }
  ]
}

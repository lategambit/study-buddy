# Quadratische Funktionen auf einen Blick

## 1. Drei Schreibweisen
| Form | Aussehen | Das siehst du sofort |
|---|---|---|
| Allgemeine Form | f(x) = ax² + bx + c | Schnitt mit der y-Achse (0 \| c) |
| Scheitelform | f(x) = a(x − d)² + e | Scheitel S(d \| e) |
| Faktorisierte Form | f(x) = a(x − x₁)(x − x₂) | Nullstellen x₁ und x₂ |

Beispiel, dreimal dieselbe Parabel: 2x² + 12x + 10 = 2(x + 3)² − 8 = 2(x + 1)(x + 5)

## 2. Was a, d und e bewirken
- **a > 0:** nach oben offen, der Scheitel ist der tiefste Punkt.
- **a < 0:** nach unten offen, der Scheitel ist der höchste Punkt.
- **|a| > 1:** schmaler. **|a| < 1:** breiter. (a ist nie 0.)
- **d:** verschiebt nach rechts (d > 0) oder links (d < 0).
- **e:** verschiebt nach oben (e > 0) oder unten (e < 0).

## 3. Scheitel finden
**Mit der Formel:** xₛ = −b : (2a), dann yₛ = f(xₛ).
Beispiel f(x) = −3x² + 18x − 20: xₛ = −18 : (−6) = 3 und f(3) = 7, also S(3 | 7).

**Mit quadratischer Ergänzung:**
x² + 14x + 52 = x² + 14x + 49 − 49 + 52 = (x + 7)² + 3, also S(−7 | 3).

## 4. Nullstellen: Welcher Weg?
| Gleichung | Weg | Beispiel |
|---|---|---|
| ax² + bx = 0 | x ausklammern | 5x² − 30x = 0 → x = 0 oder x = 6 |
| ax² + c = 0 | Wurzel ziehen (±) | 4x² − 196 = 0 → x = ±7 |
| ax² + bx + c = 0 | Lösungsformel | siehe unten |

**Lösungsformel:** x = (−b ± √D) : (2a) mit D = b² − 4ac

Beispiel 3x² + 4x − 15 = 0: D = 16 + 180 = 196, x = (−4 ± 14) : 6, also x₁ = 5/3 und x₂ = −3.

**Diskriminante:** D > 0 → zwei Nullstellen, D = 0 → eine, D < 0 → keine.

## 5. Term aufstellen
- **Scheitel und Punkt bekannt:** Scheitelform nehmen, Punkt einsetzen, a berechnen.
  S(−1 | 4), P(2 | 22): 22 = a · 9 + 4, also a = 2.
- **Nullstellen und Punkt bekannt:** faktorisierte Form nehmen, ebenso vorgehen.

## 6. Typische Fehler
- (x + 3)² heißt d = −3, nicht +3.
- Beim Wurzelziehen die negative Lösung vergessen.
- In b² − 4ac das Vorzeichen von c übersehen.
- Beim Ergänzen den Faktor a nicht zuerst ausklammern.

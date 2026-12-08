# Better Annotations – Dokumentation

Better Annotations erweitert die Annotationsfarben des Zotero-Readers. Du kannst Farben benennen, ändern, weitere hinzufügen, umsortieren und mehrere Paletten als Profile speichern. Ein Abschnitt neben dem Reader zeigt die Labels mit der Zahl ihrer Annotationen. Erweiterte Funktionen ergänzen Beschreibungen, Unterkategorien auf zwei Ebenen, Labels als Tags und ein Profil je Dokument. Weitere Werkzeuge passen die Seitenleiste der Annotationen an, färben vorhandene Annotationen um, exportieren sie und machen jede Änderung rückgängig.

Diese Dokumentation beschreibt Version 1.0.0-beta.4. English: [README.md](README.md)

## Inhalt

1. [Installation](#installation)
2. [Schnellstart](#schnellstart)
3. [Wo die Farben erscheinen](#wo-die-farben-erscheinen)
4. [Der Abschnitt „Better Annotations“](#der-abschnitt-better-annotations)
5. [Die Seitenleiste der Annotationen](#die-seitenleiste-der-annotationen)
6. [Die Einstellungen](#die-einstellungen)
7. [Einstellungen: Profile](#einstellungen-profile)
8. [Einstellungen: Darstellung](#einstellungen-darstellung)
9. [Einstellungen: Bibliothek](#einstellungen-bibliothek)
10. [Einstellungen: Allgemein](#einstellungen-allgemein)
11. [Einstellungen: Über](#einstellungen-über)
12. [Updates](#updates)
13. [Sprachen](#sprachen)
14. [Daten und Datenschutz](#daten-und-datenschutz)
15. [Fehlerbehebung](#fehlerbehebung)

## Installation

1. Lade die neueste Datei `better-annotations-<version>.xpi` von der [Release-Seite](https://github.com/CorsiQa/zotero-better-annotations/releases) herunter.
2. Öffne in Zotero **Werkzeuge → Plugins**, klicke auf das Zahnrad und wähle **Plugin aus Datei installieren…**.
3. Wähle die heruntergeladene Datei aus.

Better Annotations ist mit Zotero 10 getestet und für Zotero ab Version 7 gebaut. Andere Plugins, die dieselben Menüs verändern („Highlight Color Descriptions“, „Annotation Color Customizer“, „Just Enough Color“), solltest du deaktivieren. Solange eines davon aktiv ist, weist ein Hinweis oben in den Einstellungen darauf hin und bietet an, seine Labels als Profil zu übernehmen. Ein Dialog erscheint einmal je Plugin.

Das Plugin ändert vorhandene Annotationen nie von selbst. Deine Annotationen behalten nach der Installation ihre Farben. Beim ersten Start sichert das Plugin die Farben aller Annotationen.

## Schnellstart

1. Öffne **Bearbeiten → Einstellungen** (macOS: **Zotero → Einstellungen**) und wähle **Better Annotations**. Die Seite **Profile** öffnet sich.
2. Nach der Installation ist das Profil **Standard** aktiv: Zoteros acht Farben mit ihren Farbnamen. Wähle das Beispielprofil **Zotero+** (Labels für die Literaturarbeit), klicke auf **Vorlagen ansehen** oder auf **Neues Profil…**.
3. Ändere ein Label oder klicke auf ein Farbfeld und dann auf **Speichern**. Änderungen an „Standard“ werden als neues Profil gespeichert.
4. Öffne ein PDF. Markiere Text und wähle eine Farbe, oder klicke im Abschnitt **Better Annotations** neben dem Reader auf ein Label. Zeigst du auf eine Farbe, erscheint ihr Label.

Für ein Codesystem schaltest du unter **Profile → Codesystem** **Beschreibungen verwenden** und **Unterkategorien verwenden** ein. Für ein Profil je Dokument stellst du unter **Profile → Zuordnung zu Dokumenten** **Profil gilt** auf **Je Dokument**.

## Wo die Farben erscheinen

| Ort | Was das Plugin tut |
|---|---|
| Rechtsklick auf eine Annotation | Zeigt deine Farben mit Labels. Die ersten 8 Farben (einstellbar) stehen direkt im Menü, alle weiteren im Untermenü **Weitere Farben**, danach folgt **Annotationen anpassen…**. |
| Farbmenü der Werkzeugleiste | Dieselbe Liste. Sie legt die Farbe der Werkzeuge für Hervorhebung, Unterstreichung, Notiz, Text, Bild und Freihand fest. |
| Popup nach dem Markieren | Zeigt alle sichtbaren Farben als Buttons, am Ende den Button zum Anpassen und das Label als Tooltip. |
| Werkzeugleiste des Readers | Ein Button mit dem Profil. Ein Klick öffnet das Profilmenü. Beim Zeigen oder bei Tastaturfokus erscheint die Statistik nach Labels. Ziehen am linken Rand des Buttons ändert seine Breite. Schmaler als die kleinste Breite wird er kompakt (Symbol und Pfeil). |
| Seitenleiste der Annotationen | Der Farbfilter zeigt die Labels als Tooltips. Die Liste der Annotationen lässt sich anpassen (siehe [Die Seitenleiste der Annotationen](#die-seitenleiste-der-annotationen)). |
| Abschnitt „Better Annotations“ | Im Eintragsbereich, in einem eigenen Bereich oder in einem eigenen Fenster (siehe nächstes Kapitel). |

Eine Farbe erscheint in den Menüs, wenn ihr Kontrollkästchen aktiviert und ihr Label nicht leer ist. Ein Label aus Leerzeichen zählt als Label.

**Unterkategorien.** Sind Unterkategorien eingeschaltet, öffnet das Zeigen auf eine Farbe mit Unterkategorien deren Liste: im Auswahl-Popup, im Kontextmenü einer Annotation und im Farbmenü der Werkzeugleiste, auch unter **Weitere Farben**. Ein Klick auf die Überschrift der Liste wählt die Farbe ohne Unterkategorie. Eine Unterkategorie, die du im Farbmenü der Werkzeugleiste wählst, gilt für neue Annotationen des Werkzeugs. Die Werkzeugleiste zeigt sie neben dem Profil-Button, bis du sie dort anklickst. In den Listen des Plugins tragen Unterkategorien einen Punkt in einer helleren Abstufung der Labelfarbe. Die Annotation im Dokument behält die Labelfarbe.

**Rückgängig und Wiederholen.** Strg+Z (macOS: Cmd+Z) macht die letzte Änderung an Annotationen im Reader rückgängig, Strg+Y oder Strg+Umschalt+Z (macOS: Cmd+Umschalt+Z) wiederholt sie: eine Hervorhebung mit gewähltem Label, das Umfärben, das Ablegen eines Labels, das Löschen und die übrigen Änderungen im Dokument und in der Seitenleiste des Readers. Das geht auch, solange eine Annotation noch ausgewählt ist. Das Aus- und Abwählen von Annotationen zählt nicht als Schritt. In einem Textfeld (Kommentar, Suche) wirken die Tasten auf den Text.

## Der Abschnitt „Better Annotations“

Der Abschnitt **Better Annotations** zeigt die Labels des Profils mit der Zahl der Annotationen, im Reader für das geöffnete Dokument und in der Bibliothek für die Dateien des ausgewählten Eintrags.

Die Leiste oben enthält:

- **Profilname mit ⌄**: öffnet das Profilmenü mit allen Profilen und ihrer Zahl an Annotationen im Dokument sowie **Profile verwalten…**. Wird der Platz knapp, wird der Name kürzer, damit die Buttons sichtbar bleiben.
- **Farbe nach dem Markieren beibehalten** (⇄): ausgeschaltet wechselt der Reader nach jeder Annotation zum Zeiger.
- **Ansicht** (Trichter): Jeder Klick wechselt zur nächsten Stufe. Dieses Profil; dazu die anderen Profile des Dokuments mit ihren benutzten Labels; diese Profile mit allen Labels; nur dieses Profil, auch im Dokument (Tag-Filter von Zotero, nur mit einem Profil je Dokument).
- **Beschreibungen anzeigen** (Linien): zeigt die Beschreibungen unter den Labels.
- **Alle Unterkategorien aufklappen** oder **Alle Unterkategorien zuklappen** (bei eingeschalteten Unterkategorien).
- **Einstellungen…**

In der Liste:

- **Klick auf ein Label** (Reader): schaltet das Hervorheben in dieser Farbe ein (das Unterstreichen, wenn Zoteros Popup auf Unterstreichen steht). Ein zweiter Klick schaltet zurück auf den Zeiger. Ist Text oder eine Annotation ausgewählt, färbt der Klick sie einmalig ein, das Werkzeug bleibt unverändert. Ein Klick auf eine Unterkategorie wirkt ebenso, mit der Unterkategorie.
- **Ziehen und Ablegen**: Ziehe ein Label oder eine Unterkategorie auf eine Annotation in der Seitenleiste des Readers, auf eine Hervorhebung im PDF oder auf markierten Text. Ist das Ziel eine von mehreren ausgewählten Annotationen, ändern sich alle. Auch Labels anderer Profile lassen sich ziehen; die Annotation erhält dann dieses Profil. Strg+Z (macOS: Cmd+Z) im Reader macht die Änderung rückgängig.
- **Label oder Unterkategorie ausblenden**: Ein Klick auf das Quadrat oder den Punkt blendet ihre Annotationen im Dokument und in der Seitenleiste des Readers aus; vom Quadrat oder Punkt bleibt dann nur ein dünner grauer Rand. Ein Label blendet seine Unterkategorien mit aus. Ein Klick auf ein hohles Quadrat oder einen hohlen Punkt, auch darunter, blendet es wieder ein; **Alle einblenden** unter den Summen blendet alles ein. Ausgeblendetes gehört zum Profil und bleibt in allen Dokumenten des Profils ausgeblendet, auch nach einem Neustart. Eine neue Annotation in einem ausgeblendeten Label oder einer ausgeblendeten Unterkategorie blendet sie wieder ein. Die Zahlen zählen ausgeblendete Annotationen weiter.
- **Farbfilter**: Solange in Zoteros Filter unten in der Seitenleiste des Readers Farben gewählt sind, weist ein Hinweis unter den Summen darauf hin, zusammen mit dem Hinweis auf Ausgeblendetes.
- **Dreiecke** vor einem Label oder einer Unterkategorie der Ebene 2 klappen ihre Kinder zu. Andere Profile klappen ebenso zu. Abschnitt, eigenes Fenster und Statistik teilen diesen Zustand.
- **Stift** (bei angezeigten Beschreibungen): bearbeitet die Beschreibung der Zeile, auch bei Unterkategorien und Labels anderer Profile.
- Unter der Liste: alle Annotationen des Dokuments, Annotationen ohne Profil-Tag (**Zuordnen**) und eine Warnung, wenn Profile im Dokument dieselben Farben nutzen.

**Wo der Abschnitt erscheint.** Standardmäßig steht der Abschnitt bei Zoteros Abschnitten im Eintragsbereich, mit einem Button in der Seitennavigation. Ein Rechtsklick auf den Kopf des Abschnitts oder auf seinen Button bietet **In eigenem Fenster öffnen**, **In eigenen Bereich verschieben** und **Aus der Seitenleiste entfernen**. Im eigenen Bereich steht der Button zwischen Trennlinien unter Zoteros Abschnitten, und der Abschnitt füllt den ganzen Bereich neben dem Reader, wie Zoteros Notizen. Ziehst du den Button unter die anderen Buttons, wirkt das ebenso. **Zu den Abschnitten von Zotero verschieben** oder das Zurückziehen macht es rückgängig. Unter **Darstellung → Abschnitt im Eintragsbereich** zeigst du einen entfernten Abschnitt wieder an. Im eigenen Bereich und im eigenen Fenster lässt sich die Liste so schmal ziehen, wie ihre Leiste es zulässt: Alle Buttons bleiben, der Profilname wird auf wenige Buchstaben gekürzt. Der Bereich behält seine Breite, Zoteros Abschnitte bekommen ihre gewohnte Breite zurück. Bei Zoteros Abschnitten behält der Abschnitt Zoteros Mindestbreite.

Der Kopf des Abschnitts hat außerdem zwei Buttons: **In eigenem Fenster öffnen** und **Oben anzeigen**. Das eigene Fenster zeigt dieselbe Liste, folgt dem aktiven Reader-Tab und schließt den Seitenbereich des Readers, solange es offen ist, etwa für einen zweiten Bildschirm. Es bleibt mindestens 260 × 320 px groß.

## Die Seitenleiste der Annotationen

Better Annotations passt die Liste der Annotationen links im Reader an. Die Optionen stehen unter **Darstellung → Annotationen**.

- **Zeilen**: Zotero zeigt 3 Zeilen Text und 3 Zeilen Kommentar. Mit **Eigene** stellst du 1 bis 5 Zeilen für den Text und getrennt davon für den Kommentar ein. Die ausgewählte Annotation zeigt ihren vollständigen Text.
- **Rahmen**: Die ausgewählte Annotation ist mit einem Rahmen in der Akzentfarbe markiert, ohne Zoteros blauen Hintergrund.
- **Vorschau**: Verweilt der Mauszeiger auf einer Annotation, von der etwas abgeschnitten oder ausgeblendet ist, zeigt eine Vorschau die ganze Annotation. Kommentar und Tags stehen unter einer Linie mit ihren Symbolen; das Label erscheint nicht noch einmal als Tag. Die Wartezeit stellst du unter **Allgemein → Zeiten und Animationen** ein (erweiterte Einstellung, standardmäßig 250 ms).
- **Kommentare und Tags ausblenden**: Zwei Buttons neben Zoteros Suche blenden sie in der Liste aus. Die ausgewählte Annotation zeigt sie weiter; ihr Kontextmenü bietet **Kommentar hinzufügen** und **Tags hinzufügen…**.
- **Liste folgt dem Dokument**: Ein dritter Button lässt die Liste mit dem PDF mitscrollen. Die erste sichtbare Annotation in Leserichtung gleitet an den Anfang der Liste; die Liste bewegt sich nur, wenn diese Annotation wechselt. Das funktioniert auch bei zwei Spalten, Doppelseiten und horizontalem Scrollen. Solange der Mauszeiger über der Liste ist, pausiert das. Der Button ist standardmäßig sichtbar, das Mitscrollen beginnt mit einem Klick darauf. Nur bei PDF-Dateien.
- **Nur bei Bedarf scrollen**: Ein Klick auf eine Annotation lässt die Seite stehen, solange die Annotation sichtbar ist. Sonst scrollt sie nur so weit, dass die Annotation am näheren Rand der Ansicht erscheint, unabhängig davon, ob die Liste dem Dokument folgt.
- **Farben und Tags** unten in der Seitenleiste klappen zu einem Streifen mit Pfeil zu. Ist dabei ein Farbfilter gesetzt, zeigt der Streifen ein Warnzeichen.
- **Kopf einer Annotation**: Mit einem Profil je Dokument nennt er das Profil der Annotation statt den Profil-Tag zu zeigen. Mit Unterkategorien zeigt er den Pfad wie „Crowdfunding › Success“ statt des Tags.

## Die Einstellungen

Die Einstellungen haben fünf Seiten: **Profile**, **Darstellung**, **Bibliothek**, **Allgemein** und **Über**. Jede Seite besteht aus Karten. Eine Karte ist eine Funktion mit ihren Optionen. Das „i“ neben dem Titel einer Karte erklärt sie ausführlicher.

- **Kopf**: Version, Suche nach Updates, Sprachmenü und der Schalter **Erweiterte Einstellungen**.
- **Erweiterte Einstellungen**: zeigt in jeder Karte feine Werte und seltene Varianten, abgesetzt durch eine farbige Linie. Ist der Schalter aus, zeigt ein Punkt ausgeblendete Werte, die vom Standard abweichen. Der Schalter ändert nur, was du siehst, nie einen Wert.
- **Zurücksetzen**: ↺ in einer Karte setzt ihre Optionen zurück, **Seite zurücksetzen…** am Ende einer Seite die Seite, **Alle Einstellungen zurücksetzen…** unter **Allgemein** alles. Schalter, die deine Bibliothek verändern („Profil gilt“, „Labels als Tags“, „Unterkategorien verwenden“), bleiben dabei unverändert.
- **Speichern**: Änderungen an Profilen und Farben warten in einer Leiste unten auf der Seite **Profile** (**Speichern**, **Änderungen verwerfen**). Ein Punkt am Reiter zeigt ungespeicherte Änderungen. Alle anderen Einstellungen gelten sofort.

Öffnest du die Einstellungen zum ersten Mal, wird Zoteros Einstellungsfenster so breit wie die Seite und 3/4 so hoch wie der Bildschirm und rückt in die Mitte des Bildschirms. Ein größeres Fenster behält seine Größe und wird nur zentriert, ein maximiertes bleibt, wie es ist. Unter **Allgemein → Einstellungsfenster** lässt sich das ausschalten.

## Einstellungen: Profile

### Profil

Ein Profil speichert eine vollständige Palette: Farben, Labels, Reihenfolge, Sichtbarkeit, Beschreibungen und Unterkategorien. Das hier gewählte Profil gilt für alle Dokumente. Mit einem Profil je Dokument ist es das Profil, das du bearbeitest.

| Profil | Beschreibung |
|---|---|
| **Standard** | Eingebaut und nach der Installation aktiv: Zotero ohne Änderungen, 8 Farben mit ihren Farbnamen. Es lässt sich weder ändern noch löschen. Speicherst du Änderungen daran, fragt das Plugin nach einem Namen und legt ein neues Profil an. |
| **Zotero+** | Beispielprofil, beim ersten Start angelegt. 12 Farben: die 8 Zotero-Farben sowie Türkis, Rosa, Indigo und Limette. So gelten die Labels für die Annotationen, die schon in deiner Bibliothek sind. Die ersten 8 tragen Labels für die Literaturarbeit: Kernaussage, Kritik / Limitation, Methode & Daten, Theorie & Definition, Forschungsfrage / Hypothese, Implikation, Forschungslücke, Hintergrund. Die 4 Zusatzfarben sind leer und deshalb ausgeblendet, bis du sie benennst. Es lässt sich wie eigene Profile ändern oder löschen. |
| Deine Profile | Beliebig viele eigene Paletten. |

- **Neues Profil…** fragt, womit das Profil beginnt: **Leeres Profil** (eine Farbe ohne Namen, die erste von Pastell kräftig), **Better Standard** (die 8 Labels von Zotero+ in der Palette Pastell kräftig, damit es keine Farbe mit den Annotationen teilt, die schon in deiner Bibliothek sind), **Zotero+** oder **Kopie der aktuellen Palette** (einschließlich ungespeicherter Änderungen). Danach fragt es nach dem Namen und zeigt das neue Profil. Profile aus den Vorlagen nutzen ebenfalls die Palette Pastell kräftig. **+** schlägt eine freie Farbe der Palette vor, die das Profil am meisten nutzt.
- **Umbenennen…** und **Löschen…** gelten für deine eigenen Profile.
- **Profil exportieren…** speichert das angezeigte Profil als eigene JSON-Datei; der Dateiname enthält den Profilnamen. **Profil importieren…** fügt ein solches Profil hinzu und zeigt es an. So tauschst du Profile mit Kollegen aus, etwa wenn ihr in einer Gruppenbibliothek arbeitet. Gibt es den Namen schon, erhält das importierte Profil eine Nummer.
- **Vorlagen ansehen** öffnet die Vorlagenbibliothek (siehe unten).

Wechselst du das Profil, während Änderungen ungespeichert sind, fragt das Plugin, ob es sie speichern soll. Ein Profilwechsel ändert nie Annotationen, nur die Labels, die für sie angezeigt werden.

### Vorlagenbibliothek

Die Bibliothek bietet fertige Profile als Ausgangspunkt. **Als neues Profil übernehmen…** legt aus einer Vorlage ein neues Profil an, das du frei ändern kannst. Jedes Label der sechs Vorlagen aus der Forschung bringt eine Beschreibung in einem Satz mit. Sie wird mit der Vorlage übernommen und in der Bibliothek als Tooltip gezeigt.

| Vorlage | Grundlage | Labels |
|---|---|---|
| Zotero+ (Plugin-Standard) | Standard dieses Plugins | Kernaussage, Kritik / Limitation, Methode & Daten, Theorie & Definition, Forschungsfrage / Hypothese, Implikation, Forschungslücke, Hintergrund; vier leere Farben (Zoteros Farben) |
| Better Standard | Standard dieses Plugins | dieselben acht Labels in der Palette Pastell kräftig, ohne leere Farben |
| Literaturreview: TCCM | Paul & Rosado-Serrano (2019) | Theorie, Kontext, Merkmale (Konstrukte), Methodik, Ergebnis, Zukünftige Forschung |
| Literaturreview: ADO | Paul & Benito (2018) | Antecedents, Entscheidungen, Outcomes, Moderatoren & Mediatoren, Theorie, Methode, Zukünftige Forschung |
| Argumentationsanalyse: Toulmin | Toulmin (1958) | Behauptung, Daten / Belege, Schlussregel, Stützung, Einschränkung, Ausnahme / Einwand |
| Grounded Theory: Kodierparadigma | Strauss & Corbin (1990) | Phänomen, Ursächliche Bedingungen, Kontext, Intervenierende Bedingungen, Handlungen / Interaktionen, Konsequenzen, Memo |
| Evidenzextraktion: PICO | Richardson et al. (1995) | Population, Intervention / Exposition, Vergleich, Endpunkt, Studiendesign, Effekt / Ergebnis, Verzerrungsrisiko |
| Lese-Workflow | gängige Praxis | Kernpunkt, Zum Zitieren, Zustimmung, Widerspruch, Frage / Unklar, Definition, Nachverfolgen (Quelle), Eigene Idee |

Eine Community-Sammlung zum Teilen eigener Schemata ist in Vorbereitung. Bis dahin tauschst du Profile als Dateien aus.

### Farben

Jede Zeile der Liste ist eine Farbe. Ein Profil fasst bis zu 40 Farben.

- **⠿** Griff: ziehen zum Umsortieren. Alt+↑/↓ im Textfeld verschiebt die Zeile ebenfalls.
- **Kontrollkästchen**: Farbe in den Menüs zeigen oder ausblenden.
- **Nummer**: Position in den Menüs. Ausgeblendete Farben zeigen „–“. Eine Linie markiert, wo das Untermenü **Weitere Farben** beginnt.
- **Farbfeld**: öffnet den Farbwähler.
- **Label**: der Name, der in den Menüs erscheint.
- **Zähler**: wie viele deiner anderen Profile diese Farbe nutzen (zwei Quadrate; der Tooltip nennt sie) und wie viele Annotationen in deinen Bibliotheken sie nutzen (Marker).
- **Beschreibung** (bei eingeschalteten Beschreibungen): Ein Klick auf den grauen Text unter dem Label öffnet ein Feld.
- **+** (bei eingeschalteten Unterkategorien): fügt unter dem Label eine Unterkategorie hinzu.
- **✕**: entfernt die Farbe aus dem Profil. Annotationen behalten ihre Farbe.

**Unterkategorien** stehen als Zeilen unter ihrem Label. Eine Unterkategorie der Ebene 2 beginnt bündig mit dem Textfeld ihres Labels, eine der Ebene 3 bündig mit dem Textfeld der Ebene 2. Ihr **+** fügt eine Unterkategorie der Ebene 3 hinzu. Ihr Farbfeld zeigt die Abstufung der Labelfarbe und lässt sich nicht bearbeiten. Der Button über der Liste klappt alle Unterkategorien auf oder zu.

**Zwischen Ebenen verschieben.** Ziehe ein Label oder eine Unterkategorie an ihrem Griff: Die anderen Zeilen weichen aus, und ein Rahmen in der Akzentfarbe zeigt, wo und auf welcher Ebene sie landet. Am Ende einer Gruppe wählt eine Bewegung zur Seite die Ebene (weiter links ist höher). Verweilst du auf dem Textfeld eines Labels oder einer Unterkategorie, öffnet sich ihre Liste (die Wartezeit steht unter **Allgemein → Zeiten und Animationen**). Esc bricht ab. Mit der Tastatur macht Alt+→ im Textfeld eine Zeile zum letzten Kind der Zeile darüber, Alt+← verschiebt sie eine Ebene nach oben; ein Screenreader sagt das Ergebnis an. Ein Label kann zur Unterkategorie werden und umgekehrt. Beim Speichern fragt das Plugin, ob die betroffenen Annotationen den neuen Tag und die neue Farbe erhalten. Die Änderung steht im Verlauf und lässt sich rückgängig machen.

Unter der Liste:

- **Auf Zotero+ zurücksetzen…** ersetzt die Palette durch die Vorgabe.
- **Palette anwenden…** überträgt das ganze Profil auf eine andere Palette (etwa Pastell). Die Farben werden über ihre Position in der Reihenfolge von Zotero+ zugeordnet, die Labels bleiben gleich.
- **Label hinzufügen** fügt am Ende ein neues Label mit einer freien Farbe der Palette hinzu.
- **Speichern** sichert das Profil. Hast du Farben geändert, die schon von Annotationen genutzt werden, fragt das Plugin, ob diese Annotationen mit umgefärbt werden sollen. Hast du ein Label oder eine Unterkategorie umbenannt, die schon als Tag genutzt wird, fragt es, ob die Tags umbenannt werden sollen. Gelöschte Unterkategorien können ihre Tags mitnehmen.

### Farbwähler

Der Farbwähler bietet ein Feld für Sättigung und Helligkeit, einen Farbton-Regler, ein Hex-Feld, den Farbwähler deines Betriebssystems und sieben Paletten mit je 12 Farben: Zotero+, Pastell kräftig, Pastell, Neon, Kräftig, Gedeckt und Erdtöne. Darunter zeigt **Zuletzt verwendet** die letzten 12 gewählten Farben; diese Reihe erscheint auch unter **Palette anwenden…**. **Sortiert** zeigt die Paletten nach Farbton geordnet, **Zotero** in der Reihenfolge der Plätze von Zotero+. So siehst du, welche Farben einander entsprechen. Zotero+ behält immer seine eigene Reihenfolge. Esc stellt die vorige Farbe wieder her.

### Codesystem

Funktionen für die qualitative Datenanalyse. Nach der Installation sind alle aus.

**Beschreibungen verwenden.** Eine Beschreibung sagt, wofür ein Label oder eine Unterkategorie steht und wann du sie verwendest, etwa die Definition eines Codes. Beschreibungen sind reiner Text mit Zeilenumbrüchen, bis zu 2000 Zeichen. Sie erscheinen in den Tooltips der Menüs und des Popups, im Abschnitt, im eigenen Fenster, in der Statistik (optional) und als Spalte im Export. Unter **Darstellung** legst du fest, wo sie erscheinen. Profildateien und Komplettsicherungen enthalten sie.

**Unterkategorien verwenden.** Jedes Label kann zwei weitere Ebenen erhalten, etwa Methode › Interview › Leitfaden, mit bis zu 50 Unterkategorien unter jedem Label oder jeder Unterkategorie. Du legst sie in der Farbliste an (siehe oben) und wählst sie in den Menüs, im Popup und im Abschnitt. Eine Annotation hat höchstens eine Unterkategorie. Das Plugin speichert sie als einen Tag mit dem ganzen Pfad, „Label/Unterkategorie/Ebene 3“, mit dem Präfix von „Labels als Tags“ davor. Erhält eine Annotation eine andere Farbe, übernimmt sie die gleichnamige Unterkategorie der neuen Farbe, sonst keine. Schaltest du die Funktion aus, werden die Unterkategorien ausgeblendet; vorhandene Tags bleiben.

- **Farbe des Labels abstufen**: Unterkategorien zeigen je Ebene eine hellere Abstufung, die das Plugin berechnet, auch bei sehr hellen Farben wie Gelb. Aus: die Labelfarbe.
- **Unterkategorien in der Statistik der Werkzeugleiste zeigen**: standardmäßig aus.
- **Tags der Unterkategorien entfernen…** entfernt alle Tags von Unterkategorien von deinen Annotationen, mit Rückgängig im Verlauf. Die Zeile zeigt, wie viele Annotationen solche Tags haben, auch bei ausgeschalteter Funktion.

### Zuordnung zu Dokumenten

**Profil gilt** legt fest, ob ein Profil **Für alle Dokumente** gilt oder jedes Dokument sein eigenes behält (**Je Dokument**).

Mit **Je Dokument** verwendet das Plugin beim Öffnen eines Dokuments in dieser Reihenfolge:

1. das Profil, das du zuletzt in diesem Dokument gewählt hast,
2. das Profil der meisten seiner Annotationen,
3. die erste Regel für die Sammlung, aus der das Dokument geöffnet wurde (oder eine seiner Sammlungen),
4. das Standardprofil.

Neue Annotationen erhalten einen Profil-Tag wie „ZBA: Literature Review“ (in allen Sprachen gleich). Der Tag hält fest, zu welchem Profil eine Annotation gehört. So kann dieselbe Farbe in verschiedenen Profilen Verschiedenes bedeuten. Der Tag wird mit der Bibliothek synchronisiert, erscheint im Tag-Filter und im Export und lässt sich in der Farbe des Plugins markieren, wenn einer von Zoteros neun Plätzen für farbige Tags frei ist (**Darstellung → Annotationen**).

Nur der Profil-Tag ordnet eine Annotation einem Profil zu. Annotationen ohne Tag zählen als „Standard“, wenn sie eine von Zoteros Farben haben, sonst als „Ohne Profil“. **Zuordnen** im Abschnitt oder **Bibliothek → Profil zuordnen** für einen beliebigen Bereich gibt ihnen den Tag des Dokumentprofils für dessen Farben, sonst den Tag des Profils mit ihrer Farbe. Erhält eine Annotation eine Farbe, die ihr Profil nicht hat, wechselt sie in das Profil mit dieser Farbe.

- **Standardprofil**: für Dokumente ohne eigene Wahl, ohne Profil-Tags und ohne passende Regel.
- **Beim Öffnen nur Annotationen des Dokumentprofils zeigen**: schaltet Zoteros Tag-Filter ein.
- **Regeln für Sammlungen**: geben den Dokumenten einer Sammlung ein Profil, auf Wunsch mit Untersammlungen. Die erste passende Regel gilt. **Regel hinzufügen** schlägt die im Hauptfenster gewählte Sammlung vor.
- Umbenennen eines Profils benennt seine Tags um. Beim Löschen eines Profils fragt das Plugin, ob seine Tags entfernt, einem anderen Profil gegeben oder behalten werden.
- Beim Wechsel auf **Je Dokument** bietet das Plugin an, alle vorhandenen Annotationen zuzuordnen (**Einschalten und zuordnen**, **Nur einschalten**). Beim Zurückwechseln fragt es, ob die Tags bleiben. Die Wahl je Dokument und die Regeln bleiben erhalten.

## Einstellungen: Darstellung

| Karte | Einstellungen |
|---|---|
| Auswahl-Popup | **Anpassen** an die Breite des Popups oder eine **Feste** Zahl von Farben je Reihe. Anpassen: Mindestanzahl Farben pro Reihe (Standard 8), nützlich mit Plugins, die dem Popup Inhalte hinzufügen, etwa Übersetzern. Fest: Elemente pro Reihe (Standard 9; der Button zum Anpassen zählt mit, bei 9 passen acht Farben und der Button in eine Reihe). **Button zum Anpassen im Auswahl-Popup anzeigen**. |
| Kontextmenü | Zahl der Farben direkt im Menü vor dem Untermenü **Weitere Farben** (Standard 8). Das Untermenü ist in Spalten zu höchstens 8 Einträgen angeordnet, damit es nicht aus dem Fenster wächst. |
| Werkzeugleiste des Readers | **Profil und Annotationen in der Werkzeugleiste des Readers anzeigen**: der Button mit der Statistik. **Darstellung**: Button (Symbol, Profilname und Pfeil) oder Kompakt (Symbol und Pfeil). **Breite** des Buttons: Flexibel (so breit wie der Profilname, bis zu einer größten Breite) oder Fest mit **Feste Breite** in px. Die Wahl von Fest übernimmt die aktuelle Breite. Ziehen am linken Rand des Buttons setzt Fest und die Breite. Optionen: Warnung zu Farben, die mehrere Profile nutzen (mit einem Profil je Dokument), Beschreibungen in der Statistik. **Werkzeuge von Zotero über der Mitte des Dokuments anordnen** (standardmäßig an) hält sie an ihrem Platz, egal wie breit der Button ist. Erweitert: **Größe der Statistik**, automatisch oder Breite und Höhe in px. Ziehen am linken, rechten oder unteren Rand der Statistik setzt dieselben Werte. |
| Abschnitt im Eintragsbereich | Schalter für den Abschnitt. **Button in der Seitenleiste**: bei den Abschnitten von Zotero oder in einem eigenen Bereich. **Abstand** (Klein, Normal) und **Textgröße** (Klein, Normal, Groß) der Liste im Abschnitt, im eigenen Bereich und im eigenen Fenster. Warnung zu gemeinsam genutzten Farben (mit einem Profil je Dokument), Beschreibungen im Abschnitt und im eigenen Fenster. |
| Annotationen | **Seitenleiste des Readers**: Zeilen für den Text und für den Kommentar (wie Zotero oder eigene, je 1 bis 5), vollständiger Text der ausgewählten Annotation, Rahmen statt Hintergrund, Vorschau, Kommentare ausblenden, Tags ausblenden, Buttons neben der Suche. **Scrollen**: nur bei Bedarf scrollen, Button „Liste folgt dem Dokument“. **Profil-Tags** (mit einem Profil je Dokument): das Profil im Kopf der Annotation statt des Profil-Tags anzeigen, Profil-Tags in Zotero farbig markieren. |

Ob eine Farbe hervorhebt oder unterstreicht, entscheidet Zoteros eigener Umschalter unter den Farben im Popup. Zotero merkt sich die letzte Wahl.

## Einstellungen: Bibliothek

Die Funktionen dieser Seite ändern Annotationen in deinen Bibliotheken. Jede fragt vorher nach, erklärt die Folgen und wird im Verlauf festgehalten, damit sie sich rückgängig machen lässt.

### Labels als Tags

Eingeschaltet erhält jede neue Annotation und jede Annotation, deren Farbe sich ändert, das Label ihrer Farbe als Tag. Die Tags kommen aus dem Profil, zu dem die Annotation zählt, und nur von Farben mit sichtbarem Label; „Standard“ fügt keine Tags hinzu. Erweitert: ein **Präfix für Tags** wie `#` oder `code: ` für Tags, die ab jetzt hinzukommen, auch für Unterkategorien.

Das Plugin führt eine Liste der Tags, die es hinzugefügt hat (`tags.json`). Deshalb kann es

- diese Tags umbenennen, wenn du ein Label umbenennst,
- alle entfernen (**Plugin-Tags entfernen…**, auch bei ausgeschalteter Funktion),
- sie erneut hinzufügen oder mit dem Profil abgleichen (**Tags auf vorhandene Annotationen anwenden…**),

ohne Tags anzufassen, die du selbst vergeben hast.

### Annotationen umfärben

Ändert die Farbe aller Annotationen, die eine Farbe nutzen, etwa um zwei Kategorien zusammenzuführen oder vorhandene Annotationen auf eine neue Palette zu übertragen.

- **Annotationen in** legt den Bereich fest. Er bezieht sich auf das Hauptfenster von Zotero: das geöffnete Dokument, die ausgewählten Einträge, die ausgewählte Sammlung, ihre übergeordnete Sammlung (auf Wunsch mit Untersammlungen), die ausgewählte Bibliothek oder alle Bibliotheken. Änderst du die Auswahl im Hauptfenster, klicke auf **Aktualisieren**.
- **Von** listet die Farben, die Annotationen in diesem Bereich nutzen, mit ihrer Anzahl. Der Name kommt aus dem Profil auf der Seite **Profile**, sonst aus einem anderen Profil (mit dessen Namen in Klammern), sonst ist es der Farbname oder Hex-Code.
- **Nach** listet die Farben des Profils auf der Seite **Profile**, einschließlich ungespeicherter Änderungen, etwa nach **Palette anwenden…**. Danach folgen weitere genutzte Farben, damit du Codes zusammenführen kannst.
- **Tags anpassen** gibt den Annotationen das Label der neuen Farbe als Tag und ersetzt einen bisherigen Plugin-Tag. Das Kästchen ist angehakt, wenn Tags eingeschaltet sind.

Annotationen in schreibgeschützten Gruppenbibliotheken und Annotationen, die in der PDF-Datei gespeichert sind, werden übersprungen. Änderst du auf der Seite **Profile** Farben, die schon genutzt werden, fragt auch **Speichern**, ob vorhandene Annotationen umgefärbt werden sollen. Das gilt dann für alle Bibliotheken.

### Profil zuordnen

Nur mit einem Profil je Dokument. Gibt Annotationen ohne Profil-Tag in einem Bereich den Tag eines Profils: Annotationen in seinen Farben erhalten seinen Tag, die anderen den Tag des Profils mit ihrer Farbe.

### Annotationen exportieren

Exportiert Annotationen als Tabelle mit einer Zeile je Annotation. Den Bereich wählst du wie beim Umfärben, mit einem Profil je Dokument auch das Profil.

| Spalte | Inhalt |
|---|---|
| Nr., Label, Unterkategorie, Unterkategorie (Ebene 3), Typ | Laufende Nummer (in Excel in der Farbe der Annotation; CSV hat eine Spalte mit dem Hex-Code), das Label aus dem Profil der Annotation, ihre Unterkategorien, Hervorhebung, Unterstreichung, Notiz, Text, Bild oder Zeichnung |
| Auszug, Kommentar | Markierter Text oder das Bild von Bild- und Zeichnungsannotationen (in CSV ein Platzhalter wie „[Bild]“) und dein Kommentar |
| Seite, Zitation, Link | Seitenlabel, Zitation als „Autor (Jahr)“ und ein Link, der die Annotation in Zotero öffnet |
| Details | Beschreibung des Labels (optional), Tags ohne Profil-Tags, Profil (mit einem Profil je Dokument), erstellt, geändert, erstellt von (Gruppenbibliotheken) |
| Quelle | Titel, Autoren, Jahr, Sammlungen und Dateiname des übergeordneten Eintrags |

In Excel lassen sich die Gruppen „Details“ und „Quelle“ einklappen, die Spaltenbreiten folgen dem Inhalt und Bilder werden auf die Spalte skaliert. Nach dem Export öffnet sich der Ordner mit der Datei.

| Format | Geeignet für |
|---|---|
| Excel (.xlsx) | Sichten, Filtern und Sortieren. Farbige Zellen, eingebettete Bilder, Links zurück zu Zotero, eine fixierte Kopfzeile mit Filtern und die Blätter „Labels“ (Labels mit Beschreibungen und Anzahl) und „Info“ (Profil, Bereich, Datum). |
| CSV (.csv) | R, Python, SPSS und andere Statistiksoftware. UTF-8 mit Kommas, ohne Farben und Bilder. |
| HTML (.html) | Lesen, Drucken oder Speichern als PDF. Nach Quelle oder Label gruppiert, mit Farben, Bildern und den Beschreibungen in einer Legende. |

Optionen: nach Quelle und Seite oder nach Label ordnen, Bilder einbeziehen, die Beschreibungen als Spalte hinzufügen, nur Annotationen, deren Farbe ein Label hat.

Bilder von Bild- und Zeichnungsannotationen kommen aus Zoteros Cache. Fehlt ein Bild, bittet das Plugin Zotero, es zu erzeugen. Gelingt das nicht, öffne das Dokument einmal in Zotero.

## Einstellungen: Allgemein

| Karte | Einstellungen |
|---|---|
| Akzentfarbe (erweitert) | Farbe der eigenen Hervorhebungen des Plugins: Zotero-Blau (Standard), Annotation Amethyst, Grau oder eine eigene Farbe. Sie markiert Profil und Unterkategorie im Kopf einer Annotation, den Rahmen der ausgewählten Annotation, das Ziel beim Ziehen einer Farbe und das gewählte Label im Abschnitt. Buttons und Fokus in den Einstellungen behalten Zoteros Akzentfarbe. |
| Zeiten und Animationen | **Animationen** an oder aus (standardmäßig 160 ms). Wünscht das System weniger Bewegung, sagt ein Hinweis, was das Plugin tut. Erweitert: eine Verzögerung für alles, was beim Zeigen erscheint (Labels der Farben, Statistik; 250 ms), oder eine Verzögerung je Element, die Zeit, bis Statistik und **Weitere Farben** schließen, die Wartezeit beim Ziehen (300 ms), die Wartezeit für die Vorschau in der Seitenleiste (250 ms) und die Dauer der Animationen. |
| Menüs (erweitert) | Jeder Eintrag, den das Plugin Zoteros Menüs hinzufügt, lässt sich ausschalten: **Annotationen anpassen…** im Kontextmenü einer Annotation und im Farbmenü der Werkzeugleiste; **In eigenem Fenster öffnen**, **In eigenen Bereich verschieben** und **Aus der Seitenleiste entfernen** im Menü des Abschnitts. |
| Einstellungsfenster | **Fenster anpassen und zentrieren** (standardmäßig an): Werden diese Einstellungen zum ersten Mal in einem Fenster gezeigt, wird es so breit wie die Seite, 3/4 so hoch wie der Bildschirm und rückt in die Mitte des Bildschirms. Aus: Das Fenster behält Größe und Lage. |
| Sicherung | **Einstellungen und Profile**, **Farben der Annotationen** und **Verlauf** (siehe unten). |
| Zurücksetzen | **Alle Einstellungen zurücksetzen…** setzt jede Einstellung auf allen Seiten auf ihren Standard zurück, nach einer Rückfrage und auf Wunsch nach einer Komplettsicherung (**Sichern und zurücksetzen**). Profile, Farben, Labels und die Schalter, die deine Bibliothek verändern, bleiben, wie sie sind. |

### Komplettsicherung

**Komplettsicherung erstellen…** speichert alle Daten des Plugins in einer JSON-Datei: Profile, Einstellungen, Regeln für Sammlungen, das je Dokument gewählte Profil, die Liste der Plugin-Tags, den Verlauf und die Sicherungen der Annotationsfarben. Annotationen, PDFs und andere Zotero-Daten sind nicht enthalten. Sie kommen über die Zotero-Synchronisierung oder aus deinem Zotero-Datenverzeichnis.

Auf einem neuen Rechner richtest du Zotero wie gewohnt ein, installierst das Plugin und wählst **Komplettsicherung laden…**. Bibliotheken sind übertragbar gespeichert („Meine Bibliothek“ oder die Gruppen-ID), damit Tags und Verlauf auch dort funktionieren. Vor dem Laden sichert das Plugin den aktuellen Stand im Ordner `full-backups`.

### Farben der Annotationen

Eine Sicherung speichert die Farbe jeder Annotation. Die erste Sicherung entsteht automatisch beim ersten Start („vor der Installation“). **Wiederherstellen…** setzt die Farben zurück und entfernt alle Plugin-Tags. Später angelegte Annotationen und deine eigenen Tags bleiben unverändert.

### Verlauf

Listet jede Änderung, die das Plugin an Annotationen vorgenommen hat (bis zu 50 Einträge). **Rückgängig…** nimmt einen Eintrag zurück. Annotationen, die inzwischen gelöscht oder erneut geändert wurden, werden übersprungen.

## Einstellungen: Über

Zeigt Version, Kompatibilität und Lizenz, die anderen Plugins der Familie „Better for Zotero“ (**Verwandte Plugins**), Links zu dieser Dokumentation, den Versionshinweisen, **Problem melden**, **Funktion vorschlagen** (Formulare im Issue-Tracker auf GitHub) und dem Quellcode, die Credits und den Datenordner (**Ordner anzeigen**).

## Updates

Zotero sucht automatisch nach Plugin-Updates. **Nach Updates suchen** im Kopf startet dieselbe Prüfung sofort und installiert ein verfügbares Update über Zoteros Add-on-Verwaltung. Der Kopf zeigt, ob du die neueste Version hast.

Ob Zotero Updates selbst installiert, legst du je Plugin unter **Werkzeuge → Plugins → Better Annotations → Automatische Updates erlauben** fest. „Standard“ folgt der allgemeinen Einstellung im Zahnradmenü der Plugin-Verwaltung. Öffnest du die Einstellungen des Plugins, prüft es ebenfalls. Sind automatische Updates erlaubt, installiert es eine neue Version sofort, wie Zoteros Plugin-Verwaltung (außer bei ungespeicherten Änderungen). Sind automatische Updates für dieses Plugin aus, bietet ein Hinweis im Kopf **Update installieren** und **Automatische Updates einschalten**. Im Hintergrund prüft das Plugin nicht selbst; das übernimmt Zotero.

## Sprachen

Standardmäßig nutzt das Plugin die Sprache von Zotero („Zotero-Sprache“). Verfügbar: Englisch, Deutsch, Spanisch, Französisch, Italienisch, Japanisch, Polnisch, Portugiesisch, Russisch, vereinfachtes und traditionelles Chinesisch. Andere Sprachen fallen auf Englisch zurück. Die Sprache änderst du im Kopf.

## Daten und Datenschutz

Alle Daten liegen in `<Zotero-Datenverzeichnis>/better-annotations/`:

| Datei | Inhalt |
|---|---|
| `profiles.json` | Profile, Einstellungen und Regeln für Sammlungen (vorheriger Stand in `profiles.json.bak`, vor der Umstellung auf beta.3 auch `profiles.before-v5.json`) |
| `documents.json` | Von Hand gewähltes Profil je Dokument |
| `tags.json` | Vom Plugin hinzugefügte Tags |
| `history.json` | Verlauf der Änderungen zum Rückgängigmachen |
| `backups/` | Sicherungen der Annotationsfarben |
| `full-backups/` | Automatischer Stand vor dem Laden einer Komplettsicherung |

Profile liegen auf deinem Rechner und werden von Zotero nicht synchronisiert. Um sie auf einen anderen Rechner zu übertragen, nutze **Komplettsicherung erstellen…** oder exportiere einzelne Profile.

Deinstallierst du das Plugin, bleibt dieser Ordner erhalten, damit eine spätere Installation deine Profile wiederfindet. Lösche ihn von Hand, wenn du ihn nicht mehr brauchst. Tags, die das Plugin hinzugefügt hat, bleiben an deinen Annotationen. Entferne sie vor der Deinstallation mit **Plugin-Tags entfernen…** und **Tags der Unterkategorien entfernen…**, wenn du sie nicht behalten willst.

In der Zotero-Datenbank speichert das Plugin nur die Annotationsfarben und Tags, die du bewusst änderst. Der einzige Netzwerkzugriff ist die Update-Prüfung über Zoteros eigenen Mechanismus.

## Fehlerbehebung

**Jede Farbe unterstreicht statt hervorzuheben.** Klicke auf die linke Hälfte des Umschalters unter den Farben im Auswahl-Popup. Zotero merkt sich diese Wahl.

**Markierter Text wird sofort gelb hervorgehoben, ohne Popup.** Das Werkzeug zum Hervorheben in der Werkzeugleiste ist aktiv. Klicke erneut darauf oder drücke Esc.

**Neue Annotationen erhalten eine Unterkategorie, die ich nicht gewählt habe.** Eine im Farbmenü der Werkzeugleiste gewählte Unterkategorie gilt für neue Annotationen des Werkzeugs. Klicke sie neben dem Profil-Button an, um sie nicht mehr zu verwenden.

**Die Menüs sehen aus wie Zoteros Originalmenüs oder zeigen andere Labels.** Ein anderes Plugin verändert vielleicht dieselben Menüs (für die bekannten zeigen die Einstellungen einen Hinweis), oder ein Zotero-Update hat den Reader geändert. Deaktiviere andere Farb-Plugins und melde das Problem mit der Debug-Ausgabe (**Hilfe → Debug-Ausgabe protokollieren**, Zeilen, die mit `[BetterAnnotations]` beginnen).

**Die Buttons in der Werkzeugleiste fehlen.** Sie werden Dokumenten hinzugefügt, die nach dem Start des Plugins geöffnet werden. Bereits geöffnete Dokumente erhalten sie innerhalb weniger Sekunden.

**Der Abschnitt fehlt.** Schalte ihn unter **Darstellung → Abschnitt im Eintragsbereich** ein, oder klicke mit rechts auf die Seitennavigation und zeige ihn wieder an.

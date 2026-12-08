/* Better Annotations – template library
 *
 * Ready-made profiles based on established frameworks and common reading workflows.
 * Using a template creates an own profile that can be edited freely. The first
 * two entries (builtin) are the plugin's own Zotero+ (Zotero's colors) and Better
 * Standard (its eight labels in Pastel Bold); their strings come from the locale files.
 * Colors of the other templates: palette Pastel Bold in the slots of Zotero+ (beta.4,
 * decision of 2026-12-08), so that a profile from a template does not share Zotero's colors.
 * descriptions: one sentence per label (same order), taken over as the
 * descriptions of the labels (phase 5 of beta.3).
 */

/* global BetterAnnotations */

BetterAnnotations.TEMPLATES = [
  {
    "id": "zoteroplus",
    "builtin": true,
    "source": null,
    "colors": [
      "#ffd400",
      "#ff6666",
      "#5fb236",
      "#2ea8e5",
      "#a28ae5",
      "#e56eee",
      "#f19837",
      "#aaaaaa",
      "#2bc4a9",
      "#ff85b8",
      "#6b7ff0",
      "#b4d334"
    ],
    "text": {}
  },
  {
    "id": "betterstandard",
    "builtin": true,
    "source": null,
    "colors": [
      "#ffd966",
      "#ff8f8f",
      "#93d67f",
      "#7dc4ee",
      "#b29df2",
      "#eb8fe8",
      "#ffb26b",
      "#bdbdbd"
    ],
    "text": {}
  },
  {
    "id": "tccm",
    "source": "Paul & Rosado-Serrano (2019)",
    "colors": [
      "#7dc4ee",
      "#93d67f",
      "#b29df2",
      "#ffb26b",
      "#ffd966",
      "#ff8f8f"
    ],
    "text": {
      "en": {
        "name": "Literature Review: TCCM",
        "description": "Structures a review along theory, context, characteristics and methodology. Widely used for systematic literature reviews.",
        "labels": [
          "Theory",
          "Context",
          "Characteristics (Constructs)",
          "Methodology",
          "Finding",
          "Future Research"
        ],
        "descriptions": [
          "Theories and theoretical lenses the study draws on.",
          "Setting of the study: country, industry, organization or period.",
          "Constructs and variables the study examines and how it defines them.",
          "Research design, data, sample and methods of analysis.",
          "A result of the study.",
          "Gaps, limitations and directions for further research."
        ]
      },
      "de": {
        "name": "Literaturreview: TCCM",
        "description": "Gliedert ein Review nach Theorie, Kontext, Merkmalen und Methodik. In systematischen Literaturreviews weit verbreitet.",
        "labels": [
          "Theorie",
          "Kontext",
          "Merkmale (Konstrukte)",
          "Methodik",
          "Ergebnis",
          "Zukünftige Forschung"
        ],
        "descriptions": [
          "Theorien und theoretische Perspektiven, auf die sich die Studie stützt.",
          "Rahmen der Studie: Land, Branche, Organisation oder Zeitraum.",
          "Konstrukte und Variablen der Studie und wie sie definiert sind.",
          "Forschungsdesign, Daten, Stichprobe und Auswertungsmethoden.",
          "Ein Ergebnis der Studie.",
          "Lücken, Grenzen und Ansätze für weitere Forschung."
        ]
      },
      "es": {
        "name": "Revisión de literatura: TCCM",
        "description": "Estructura una revisión según teoría, contexto, características y metodología. Muy usado en revisiones sistemáticas de la literatura.",
        "labels": [
          "Teoría",
          "Contexto",
          "Características (constructos)",
          "Metodología",
          "Hallazgo",
          "Investigación futura"
        ],
        "descriptions": [
          "Teorías y enfoques teóricos en los que se basa el estudio.",
          "Marco del estudio: país, sector, organización o período.",
          "Constructos y variables que examina el estudio y cómo los define.",
          "Diseño de investigación, datos, muestra y métodos de análisis.",
          "Un resultado del estudio.",
          "Vacíos, limitaciones y líneas para futuras investigaciones."
        ]
      },
      "fr": {
        "name": "Revue de littérature : TCCM",
        "description": "Structure une revue selon la théorie, le contexte, les caractéristiques et la méthodologie. Très utilisé pour les revues systématiques de la littérature.",
        "labels": [
          "Théorie",
          "Contexte",
          "Caractéristiques (construits)",
          "Méthodologie",
          "Résultat",
          "Recherches futures"
        ],
        "descriptions": [
          "Théories et cadres théoriques sur lesquels s’appuie l’étude.",
          "Cadre de l’étude : pays, secteur, organisation ou période.",
          "Construits et variables étudiés et leur définition.",
          "Plan de recherche, données, échantillon et méthodes d’analyse.",
          "Un résultat de l’étude.",
          "Lacunes, limites et pistes de recherche."
        ]
      },
      "it": {
        "name": "Revisione della letteratura: TCCM",
        "description": "Struttura una revisione secondo teoria, contesto, caratteristiche e metodologia. Molto usato nelle revisioni sistematiche della letteratura.",
        "labels": [
          "Teoria",
          "Contesto",
          "Caratteristiche (costrutti)",
          "Metodologia",
          "Risultato",
          "Ricerca futura"
        ],
        "descriptions": [
          "Teorie e prospettive teoriche su cui si basa lo studio.",
          "Contesto dello studio: paese, settore, organizzazione o periodo.",
          "Costrutti e variabili esaminati e come sono definiti.",
          "Disegno di ricerca, dati, campione e metodi di analisi.",
          "Un risultato dello studio.",
          "Lacune, limiti e direzioni per la ricerca futura."
        ]
      },
      "zh": {
        "name": "文献综述：TCCM",
        "description": "按理论、情境、特征和方法组织综述。在系统性文献综述中广泛使用。",
        "labels": [
          "理论",
          "情境",
          "特征（构念）",
          "方法",
          "发现",
          "未来研究"
        ],
        "descriptions": [
          "研究所依据的理论和理论视角。",
          "研究背景：国家、行业、组织或时期。",
          "研究考察的构念和变量及其定义。",
          "研究设计、数据、样本和分析方法。",
          "研究的一项结果。",
          "研究空白、局限和未来研究方向。"
        ]
      },
      "ja": {
        "name": "文献レビュー：TCCM",
        "description": "理論、文脈、特性、方法論に沿ってレビューを構成します。システマティック・レビューで広く使われています。",
        "labels": [
          "理論",
          "文脈",
          "特性（構成概念）",
          "方法論",
          "知見",
          "今後の研究"
        ],
        "descriptions": [
          "研究が依拠する理論や理論的視点。",
          "研究の背景：国、業界、組織、期間。",
          "研究が扱う構成概念や変数とその定義。",
          "研究デザイン、データ、サンプル、分析方法。",
          "研究の結果の一つ。",
          "残された課題、限界、今後の研究の方向。"
        ]
      },
      "pl": {
        "name": "Przegląd literatury: TCCM",
        "description": "Porządkuje przegląd według teorii, kontekstu, cech i metodologii. Często stosowany w systematycznych przeglądach literatury.",
        "labels": [
          "Teoria",
          "Kontekst",
          "Cechy (konstrukty)",
          "Metodologia",
          "Wynik",
          "Przyszłe badania"
        ],
        "descriptions": [
          "Teorie i perspektywy teoretyczne, na których opiera się badanie.",
          "Kontekst badania: kraj, branża, organizacja lub okres.",
          "Konstrukty i zmienne badania oraz ich definicje.",
          "Plan badania, dane, próba i metody analizy.",
          "Wynik badania.",
          "Luki, ograniczenia i kierunki dalszych badań."
        ]
      },
      "pt": {
        "name": "Revisão de literatura: TCCM",
        "description": "Estrutura uma revisão por teoria, contexto, características e metodologia. Muito usado em revisões sistemáticas da literatura.",
        "labels": [
          "Teoria",
          "Contexto",
          "Características (construtos)",
          "Metodologia",
          "Resultado",
          "Pesquisa futura"
        ],
        "descriptions": [
          "Teorias e lentes teóricas em que o estudo se baseia.",
          "Contexto do estudo: país, setor, organização ou período.",
          "Construtos e variáveis examinados e como são definidos.",
          "Desenho de pesquisa, dados, amostra e métodos de análise.",
          "Um resultado do estudo.",
          "Lacunas, limitações e caminhos para pesquisas futuras."
        ]
      },
      "ru": {
        "name": "Обзор литературы: TCCM",
        "description": "Структурирует обзор по теории, контексту, характеристикам и методологии. Широко используется в систематических обзорах литературы.",
        "labels": [
          "Теория",
          "Контекст",
          "Характеристики (конструкты)",
          "Методология",
          "Результат",
          "Будущие исследования"
        ],
        "descriptions": [
          "Теории и теоретические подходы, на которые опирается исследование.",
          "Контекст исследования: страна, отрасль, организация или период.",
          "Конструкты и переменные исследования и их определения.",
          "Дизайн исследования, данные, выборка и методы анализа.",
          "Результат исследования.",
          "Пробелы, ограничения и направления дальнейших исследований."
        ]
      },
      "zh-TW": {
        "name": "文獻回顧：TCCM",
        "description": "依理論、情境、特徵與方法組織文獻回顧。廣泛用於系統性文獻回顧。",
        "labels": [
          "理論",
          "情境",
          "特徵（構念）",
          "方法",
          "發現",
          "未來研究"
        ],
        "descriptions": [
          "研究所依據的理論和理論觀點。",
          "研究背景：國家、產業、組織或時期。",
          "研究探討的構念和變數及其定義。",
          "研究設計、資料、樣本和分析方法。",
          "研究的一項結果。",
          "研究缺口、限制和未來研究方向。"
        ]
      }
    }
  },
  {
    "id": "ado",
    "source": "Paul & Benito (2018)",
    "colors": [
      "#b29df2",
      "#ffd966",
      "#93d67f",
      "#ffb26b",
      "#7dc4ee",
      "#bdbdbd",
      "#ff8f8f"
    ],
    "text": {
      "en": {
        "name": "Literature Review: ADO",
        "description": "Captures what drives a phenomenon (antecedents), what actors decide or do (decisions) and what follows from it (outcomes).",
        "labels": [
          "Antecedents",
          "Decisions",
          "Outcomes",
          "Moderators & Mediators",
          "Theory",
          "Method",
          "Future Research"
        ],
        "descriptions": [
          "Factors that shape the decision or behavior under study.",
          "The decision or behavior itself and how it is made.",
          "Consequences of the decision or behavior.",
          "Conditions that change or explain the links between antecedents, decisions and outcomes.",
          "Theories used to explain the relationships.",
          "Research design, data and methods of analysis.",
          "Gaps, limitations and directions for further research."
        ]
      },
      "de": {
        "name": "Literaturreview: ADO",
        "description": "Erfasst, was ein Phänomen auslöst (Antecedents), was Akteure entscheiden oder tun (Decisions) und was daraus folgt (Outcomes).",
        "labels": [
          "Antecedents",
          "Entscheidungen",
          "Outcomes",
          "Moderatoren & Mediatoren",
          "Theorie",
          "Methode",
          "Zukünftige Forschung"
        ],
        "descriptions": [
          "Faktoren, die die untersuchte Entscheidung oder das Verhalten prägen.",
          "Die Entscheidung oder das Verhalten selbst und wie es zustande kommt.",
          "Folgen der Entscheidung oder des Verhaltens.",
          "Bedingungen, die die Zusammenhänge zwischen Ursachen, Entscheidungen und Folgen verändern oder erklären.",
          "Theorien, mit denen die Zusammenhänge erklärt werden.",
          "Forschungsdesign, Daten und Auswertungsmethoden.",
          "Lücken, Grenzen und Ansätze für weitere Forschung."
        ]
      },
      "es": {
        "name": "Revisión de literatura: ADO",
        "description": "Recoge qué impulsa un fenómeno (antecedentes), qué deciden o hacen los actores (decisiones) y qué resulta de ello (resultados).",
        "labels": [
          "Antecedentes",
          "Decisiones",
          "Resultados",
          "Moderadores y mediadores",
          "Teoría",
          "Método",
          "Investigación futura"
        ],
        "descriptions": [
          "Factores que influyen en la decisión o el comportamiento estudiado.",
          "La decisión o el comportamiento en sí y cómo se produce.",
          "Consecuencias de la decisión o el comportamiento.",
          "Condiciones que modifican o explican las relaciones entre antecedentes, decisiones y resultados.",
          "Teorías usadas para explicar las relaciones.",
          "Diseño de investigación, datos y métodos de análisis.",
          "Vacíos, limitaciones y líneas para futuras investigaciones."
        ]
      },
      "fr": {
        "name": "Revue de littérature : ADO",
        "description": "Saisit ce qui déclenche un phénomène (antécédents), ce que les acteurs décident ou font (décisions) et ce qui en résulte (résultats).",
        "labels": [
          "Antécédents",
          "Décisions",
          "Résultats",
          "Modérateurs et médiateurs",
          "Théorie",
          "Méthode",
          "Recherches futures"
        ],
        "descriptions": [
          "Facteurs qui façonnent la décision ou le comportement étudié.",
          "La décision ou le comportement lui-même et la façon dont il se forme.",
          "Conséquences de la décision ou du comportement.",
          "Conditions qui modifient ou expliquent les liens entre antécédents, décisions et résultats.",
          "Théories utilisées pour expliquer les relations.",
          "Plan de recherche, données et méthodes d’analyse.",
          "Lacunes, limites et pistes de recherche."
        ]
      },
      "it": {
        "name": "Revisione della letteratura: ADO",
        "description": "Coglie cosa determina un fenomeno (antecedenti), cosa decidono o fanno gli attori (decisioni) e cosa ne deriva (esiti).",
        "labels": [
          "Antecedenti",
          "Decisioni",
          "Esiti",
          "Moderatori e mediatori",
          "Teoria",
          "Metodo",
          "Ricerca futura"
        ],
        "descriptions": [
          "Fattori che influenzano la decisione o il comportamento studiato.",
          "La decisione o il comportamento in sé e come si forma.",
          "Conseguenze della decisione o del comportamento.",
          "Condizioni che modificano o spiegano i legami tra antecedenti, decisioni ed esiti.",
          "Teorie usate per spiegare le relazioni.",
          "Disegno di ricerca, dati e metodi di analisi.",
          "Lacune, limiti e direzioni per la ricerca futura."
        ]
      },
      "zh": {
        "name": "文献综述：ADO",
        "description": "记录现象的驱动因素（前因）、行动者的决策或行为（决策）以及由此产生的结果（结果）。",
        "labels": [
          "前因",
          "决策",
          "结果",
          "调节与中介变量",
          "理论",
          "方法",
          "未来研究"
        ],
        "descriptions": [
          "影响所研究决策或行为的因素。",
          "决策或行为本身及其形成方式。",
          "决策或行为的后果。",
          "改变或解释前因、决策与结果之间关系的条件。",
          "用于解释这些关系的理论。",
          "研究设计、数据和分析方法。",
          "研究空白、局限和未来研究方向。"
        ]
      },
      "ja": {
        "name": "文献レビュー：ADO",
        "description": "現象を引き起こすもの（先行要因）、主体が決めたり行ったりすること（意思決定）、そこから生じること（成果）を捉えます。",
        "labels": [
          "先行要因",
          "意思決定",
          "成果",
          "調整・媒介変数",
          "理論",
          "方法",
          "今後の研究"
        ],
        "descriptions": [
          "研究対象の意思決定や行動に影響する要因。",
          "意思決定や行動そのものと、その成り立ち。",
          "意思決定や行動の結果。",
          "先行要因・意思決定・結果の関係を変えたり説明したりする条件。",
          "関係を説明するために使われる理論。",
          "研究デザイン、データ、分析方法。",
          "残された課題、限界、今後の研究の方向。"
        ]
      },
      "pl": {
        "name": "Przegląd literatury: ADO",
        "description": "Ujmuje, co wywołuje zjawisko (uwarunkowania), co aktorzy decydują lub robią (decyzje) i co z tego wynika (rezultaty).",
        "labels": [
          "Uwarunkowania",
          "Decyzje",
          "Rezultaty",
          "Moderatory i mediatory",
          "Teoria",
          "Metoda",
          "Przyszłe badania"
        ],
        "descriptions": [
          "Czynniki kształtujące badaną decyzję lub zachowanie.",
          "Sama decyzja lub zachowanie i sposób, w jaki powstaje.",
          "Skutki decyzji lub zachowania.",
          "Warunki, które zmieniają lub wyjaśniają związki między uwarunkowaniami, decyzjami i skutkami.",
          "Teorie wyjaśniające te związki.",
          "Plan badania, dane i metody analizy.",
          "Luki, ograniczenia i kierunki dalszych badań."
        ]
      },
      "pt": {
        "name": "Revisão de literatura: ADO",
        "description": "Capta o que impulsiona um fenômeno (antecedentes), o que os atores decidem ou fazem (decisões) e o que resulta disso (resultados).",
        "labels": [
          "Antecedentes",
          "Decisões",
          "Resultados",
          "Moderadores e mediadores",
          "Teoria",
          "Método",
          "Pesquisa futura"
        ],
        "descriptions": [
          "Fatores que moldam a decisão ou o comportamento estudado.",
          "A decisão ou o comportamento em si e como ocorre.",
          "Consequências da decisão ou do comportamento.",
          "Condições que alteram ou explicam as relações entre antecedentes, decisões e resultados.",
          "Teorias usadas para explicar as relações.",
          "Desenho de pesquisa, dados e métodos de análise.",
          "Lacunas, limitações e caminhos para pesquisas futuras."
        ]
      },
      "ru": {
        "name": "Обзор литературы: ADO",
        "description": "Фиксирует, что вызывает явление (предпосылки), что решают или делают участники (решения) и что из этого следует (результаты).",
        "labels": [
          "Предпосылки",
          "Решения",
          "Результаты",
          "Модераторы и медиаторы",
          "Теория",
          "Метод",
          "Будущие исследования"
        ],
        "descriptions": [
          "Факторы, влияющие на изучаемое решение или поведение.",
          "Само решение или поведение и то, как оно складывается.",
          "Последствия решения или поведения.",
          "Условия, которые меняют или объясняют связи между предпосылками, решениями и результатами.",
          "Теории, объясняющие эти связи.",
          "Дизайн исследования, данные и методы анализа.",
          "Пробелы, ограничения и направления дальнейших исследований."
        ]
      },
      "zh-TW": {
        "name": "文獻回顧：ADO",
        "description": "掌握促成現象的因素（前因）、行動者的決定或作為（決策），以及由此產生的結果。",
        "labels": [
          "前因",
          "決策",
          "結果",
          "調節與中介變數",
          "理論",
          "方法",
          "未來研究"
        ],
        "descriptions": [
          "影響所研究決策或行為的因素。",
          "決策或行為本身及其形成方式。",
          "決策或行為的後果。",
          "改變或解釋前因、決策與結果之間關係的條件。",
          "用於解釋這些關係的理論。",
          "研究設計、資料和分析方法。",
          "研究缺口、限制和未來研究方向。"
        ]
      }
    }
  },
  {
    "id": "toulmin",
    "source": "Toulmin (1958)",
    "colors": [
      "#ffd966",
      "#93d67f",
      "#7dc4ee",
      "#b29df2",
      "#ffb26b",
      "#ff8f8f"
    ],
    "text": {
      "en": {
        "name": "Argument Analysis: Toulmin",
        "description": "Breaks arguments into their parts. Useful for critical reading and for analysing how authors justify their conclusions.",
        "labels": [
          "Claim",
          "Grounds / Evidence",
          "Warrant",
          "Backing",
          "Qualifier",
          "Rebuttal"
        ],
        "descriptions": [
          "The position the author argues for.",
          "Facts, data or examples that support the claim.",
          "The reasoning that links the evidence to the claim.",
          "Further support for the warrant, such as theory or authority.",
          "Words that limit how strongly or widely the claim holds.",
          "Counterarguments or conditions under which the claim does not hold."
        ]
      },
      "de": {
        "name": "Argumentationsanalyse: Toulmin",
        "description": "Zerlegt Argumente in ihre Bestandteile. Hilfreich für kritisches Lesen und um zu prüfen, wie Autoren ihre Schlüsse begründen.",
        "labels": [
          "Behauptung",
          "Daten / Belege",
          "Schlussregel",
          "Stützung",
          "Einschränkung",
          "Ausnahme / Einwand"
        ],
        "descriptions": [
          "Die Position, für die der Autor argumentiert.",
          "Fakten, Daten oder Beispiele, die die Behauptung stützen.",
          "Die Schlussregel, die die Belege mit der Behauptung verbindet.",
          "Weitere Stützung der Schlussregel, etwa durch Theorie oder Autorität.",
          "Wörter, die einschränken, wie stark oder weit die Behauptung gilt.",
          "Gegenargumente oder Bedingungen, unter denen die Behauptung nicht gilt."
        ]
      },
      "es": {
        "name": "Análisis de argumentos: Toulmin",
        "description": "Descompone los argumentos en sus partes. Útil para la lectura crítica y para analizar cómo justifican los autores sus conclusiones.",
        "labels": [
          "Afirmación",
          "Datos / Evidencia",
          "Garantía",
          "Respaldo",
          "Matizador",
          "Refutación"
        ],
        "descriptions": [
          "La postura que defiende el autor.",
          "Hechos, datos o ejemplos que respaldan la tesis.",
          "El razonamiento que une las pruebas con la tesis.",
          "Apoyo adicional para la garantía, como teoría o autoridad.",
          "Palabras que limitan cuán firme o amplia es la tesis.",
          "Contraargumentos o condiciones en que la tesis no se cumple."
        ]
      },
      "fr": {
        "name": "Analyse argumentative : Toulmin",
        "description": "Décompose les arguments en leurs éléments. Utile pour la lecture critique et pour analyser comment les auteurs justifient leurs conclusions.",
        "labels": [
          "Thèse",
          "Données / Preuves",
          "Garantie",
          "Fondement",
          "Modalisateur",
          "Réfutation"
        ],
        "descriptions": [
          "La position que défend l’auteur.",
          "Faits, données ou exemples qui appuient la thèse.",
          "Le raisonnement qui relie les preuves à la thèse.",
          "Appui supplémentaire de la garantie, comme une théorie ou une autorité.",
          "Mots qui limitent la force ou la portée de la thèse.",
          "Contre-arguments ou conditions dans lesquelles la thèse ne tient pas."
        ]
      },
      "it": {
        "name": "Analisi dell’argomentazione: Toulmin",
        "description": "Scompone gli argomenti nelle loro parti. Utile per la lettura critica e per analizzare come gli autori giustificano le conclusioni.",
        "labels": [
          "Tesi",
          "Dati / Prove",
          "Garanzia",
          "Supporto",
          "Qualificatore",
          "Confutazione"
        ],
        "descriptions": [
          "La posizione sostenuta dall’autore.",
          "Fatti, dati o esempi a sostegno della tesi.",
          "Il ragionamento che collega le prove alla tesi.",
          "Ulteriore sostegno alla garanzia, come teoria o autorità.",
          "Parole che limitano la forza o la portata della tesi.",
          "Controargomenti o condizioni in cui la tesi non vale."
        ]
      },
      "zh": {
        "name": "论证分析：图尔敏模型",
        "description": "把论证拆分为各个组成部分。适用于批判性阅读，以及分析作者如何论证其结论。",
        "labels": [
          "主张",
          "依据 / 证据",
          "保证",
          "支援",
          "限定词",
          "反驳"
        ],
        "descriptions": [
          "作者所主张的立场。",
          "支持主张的事实、数据或例子。",
          "将证据与主张联系起来的推理。",
          "对依据的进一步支持，例如理论或权威。",
          "限定主张强度或范围的词语。",
          "反驳，或主张不成立的条件。"
        ]
      },
      "ja": {
        "name": "議論分析：トゥールミン",
        "description": "議論を構成要素に分解します。批判的な読解や、著者が結論をどう正当化しているかの分析に役立ちます。",
        "labels": [
          "主張",
          "根拠 / 証拠",
          "論拠",
          "裏付け",
          "限定",
          "反論"
        ],
        "descriptions": [
          "著者が主張する立場。",
          "主張を支える事実、データ、例。",
          "根拠と主張を結びつける推論。",
          "論拠をさらに支えるもの（理論や権威など）。",
          "主張の強さや範囲を限定する語句。",
          "反論、または主張が成り立たない条件。"
        ]
      },
      "pl": {
        "name": "Analiza argumentacji: Toulmin",
        "description": "Rozkłada argumenty na części. Przydatne w krytycznym czytaniu i w analizie, jak autorzy uzasadniają wnioski.",
        "labels": [
          "Teza",
          "Podstawy / dowody",
          "Uzasadnienie",
          "Wsparcie",
          "Kwalifikator",
          "Zastrzeżenie"
        ],
        "descriptions": [
          "Stanowisko, którego broni autor.",
          "Fakty, dane lub przykłady wspierające tezę.",
          "Rozumowanie łączące dowody z tezą.",
          "Dodatkowe wsparcie racji, np. teoria lub autorytet.",
          "Słowa ograniczające siłę lub zakres tezy.",
          "Kontrargumenty lub warunki, w których teza nie obowiązuje."
        ]
      },
      "pt": {
        "name": "Análise de argumentos: Toulmin",
        "description": "Decompõe argumentos em suas partes. Útil para leitura crítica e para analisar como os autores justificam suas conclusões.",
        "labels": [
          "Alegação",
          "Dados / evidências",
          "Garantia",
          "Apoio",
          "Qualificador",
          "Refutação"
        ],
        "descriptions": [
          "A posição que o autor defende.",
          "Fatos, dados ou exemplos que sustentam a tese.",
          "O raciocínio que liga as evidências à tese.",
          "Apoio adicional à garantia, como teoria ou autoridade.",
          "Palavras que limitam a força ou o alcance da tese.",
          "Contra-argumentos ou condições em que a tese não se sustenta."
        ]
      },
      "ru": {
        "name": "Анализ аргументации: Тулмин",
        "description": "Разбирает аргументы на составные части. Полезно для критического чтения и анализа того, как авторы обосновывают выводы.",
        "labels": [
          "Тезис",
          "Основания / данные",
          "Обоснование",
          "Поддержка",
          "Модальный квалификатор",
          "Опровержение"
        ],
        "descriptions": [
          "Позиция, которую отстаивает автор.",
          "Факты, данные или примеры в поддержку тезиса.",
          "Рассуждение, связывающее доказательства с тезисом.",
          "Дополнительная поддержка обоснования, например теория или авторитет.",
          "Слова, ограничивающие силу или охват тезиса.",
          "Контраргументы или условия, при которых тезис неверен."
        ]
      },
      "zh-TW": {
        "name": "論證分析：圖爾敏模型",
        "description": "將論證拆解為各個組成部分。有助於批判性閱讀，以及分析作者如何支持其結論。",
        "labels": [
          "主張",
          "依據 / 證據",
          "保證",
          "支持",
          "限定詞",
          "反駁"
        ],
        "descriptions": [
          "作者所主張的立場。",
          "支持主張的事實、資料或例子。",
          "將證據與主張連結起來的推理。",
          "對依據的進一步支持，例如理論或權威。",
          "限定主張強度或範圍的詞語。",
          "反駁，或主張不成立的條件。"
        ]
      }
    }
  },
  {
    "id": "paradigm",
    "source": "Strauss & Corbin (1990)",
    "colors": [
      "#ffd966",
      "#ff8f8f",
      "#7dc4ee",
      "#b29df2",
      "#93d67f",
      "#ffb26b",
      "#bdbdbd"
    ],
    "text": {
      "en": {
        "name": "Grounded Theory: Paradigm Model",
        "description": "Axial coding with the coding paradigm of grounded theory: how a phenomenon arises, under which conditions it is handled and with what consequences.",
        "labels": [
          "Phenomenon",
          "Causal Conditions",
          "Context",
          "Intervening Conditions",
          "Actions / Interactions",
          "Consequences",
          "Memo"
        ],
        "descriptions": [
          "The central idea or event the data revolve around.",
          "Events and circumstances that lead to the phenomenon.",
          "Specific conditions under which the phenomenon occurs.",
          "Broader conditions that ease or constrain the actions.",
          "How people handle or respond to the phenomenon.",
          "Results of the actions and interactions.",
          "Your own analytic note, idea or question about the data."
        ]
      },
      "de": {
        "name": "Grounded Theory: Kodierparadigma",
        "description": "Axiales Kodieren mit dem Kodierparadigma der Grounded Theory: wie ein Phänomen entsteht, unter welchen Bedingungen damit umgegangen wird und mit welchen Folgen.",
        "labels": [
          "Phänomen",
          "Ursächliche Bedingungen",
          "Kontext",
          "Intervenierende Bedingungen",
          "Handlungen / Interaktionen",
          "Konsequenzen",
          "Memo"
        ],
        "descriptions": [
          "Die zentrale Idee oder das Ereignis, um das sich die Daten drehen.",
          "Ereignisse und Umstände, die zum Phänomen führen.",
          "Besondere Bedingungen, unter denen das Phänomen auftritt.",
          "Allgemeinere Bedingungen, die das Handeln erleichtern oder begrenzen.",
          "Wie Menschen mit dem Phänomen umgehen oder darauf reagieren.",
          "Ergebnisse der Handlungen und Interaktionen.",
          "Deine eigene analytische Notiz, Idee oder Frage zu den Daten."
        ]
      },
      "es": {
        "name": "Teoría fundamentada: modelo paradigmático",
        "description": "Codificación axial con el paradigma de codificación de la teoría fundamentada: cómo surge un fenómeno, en qué condiciones se aborda y con qué consecuencias.",
        "labels": [
          "Fenómeno",
          "Condiciones causales",
          "Contexto",
          "Condiciones intervinientes",
          "Acciones / interacciones",
          "Consecuencias",
          "Memo"
        ],
        "descriptions": [
          "La idea o el hecho central en torno al que giran los datos.",
          "Hechos y circunstancias que conducen al fenómeno.",
          "Condiciones específicas en las que ocurre el fenómeno.",
          "Condiciones más amplias que facilitan o limitan las acciones.",
          "Cómo las personas manejan el fenómeno o responden a él.",
          "Resultados de las acciones e interacciones.",
          "Tu propia nota analítica, idea o pregunta sobre los datos."
        ]
      },
      "fr": {
        "name": "Théorisation ancrée : modèle paradigmatique",
        "description": "Codage axial avec le paradigme de codage de la théorisation ancrée : comment un phénomène apparaît, dans quelles conditions il est traité et avec quelles conséquences.",
        "labels": [
          "Phénomène",
          "Conditions causales",
          "Contexte",
          "Conditions intervenantes",
          "Actions / interactions",
          "Conséquences",
          "Mémo"
        ],
        "descriptions": [
          "L’idée ou l’événement central autour duquel s’organisent les données.",
          "Événements et circonstances qui mènent au phénomène.",
          "Conditions particulières dans lesquelles le phénomène se produit.",
          "Conditions plus larges qui facilitent ou limitent les actions.",
          "Façon dont les personnes gèrent le phénomène ou y réagissent.",
          "Résultats des actions et des interactions.",
          "Votre propre note d’analyse, idée ou question sur les données."
        ]
      },
      "it": {
        "name": "Grounded theory: modello paradigmatico",
        "description": "Codifica assiale con il paradigma di codifica della grounded theory: come nasce un fenomeno, in quali condizioni viene gestito e con quali conseguenze.",
        "labels": [
          "Fenomeno",
          "Condizioni causali",
          "Contesto",
          "Condizioni intervenienti",
          "Azioni / interazioni",
          "Conseguenze",
          "Memo"
        ],
        "descriptions": [
          "L’idea o l’evento centrale attorno a cui ruotano i dati.",
          "Eventi e circostanze che portano al fenomeno.",
          "Condizioni specifiche in cui il fenomeno si verifica.",
          "Condizioni più ampie che facilitano o limitano le azioni.",
          "Come le persone gestiscono il fenomeno o vi reagiscono.",
          "Risultati delle azioni e delle interazioni.",
          "Una tua nota analitica, idea o domanda sui dati."
        ]
      },
      "zh": {
        "name": "扎根理论：范式模型",
        "description": "使用扎根理论的编码范式进行主轴编码：现象如何产生、在何种条件下被处理，以及产生何种后果。",
        "labels": [
          "现象",
          "因果条件",
          "情境",
          "中介条件",
          "行动 / 互动",
          "结果",
          "备忘录"
        ],
        "descriptions": [
          "数据围绕的核心观念或事件。",
          "导致该现象的事件和情境。",
          "现象发生的具体条件。",
          "促进或限制行动的更广泛条件。",
          "人们如何应对或回应该现象。",
          "行动与互动的结果。",
          "你对数据的分析备忘、想法或问题。"
        ]
      },
      "ja": {
        "name": "グラウンデッド・セオリー：パラダイムモデル",
        "description": "グラウンデッド・セオリーのコーディング・パラダイムによる軸足コーディング：現象がどう生じ、どの条件下で対処され、どのような帰結をもたらすか。",
        "labels": [
          "現象",
          "因果的条件",
          "文脈",
          "介在条件",
          "行為 / 相互作用",
          "帰結",
          "メモ"
        ],
        "descriptions": [
          "データの中心にある考えや出来事。",
          "現象につながる出来事や状況。",
          "現象が起こる具体的な条件。",
          "行為を促したり制約したりする、より広い条件。",
          "人々が現象にどう対処し、どう反応するか。",
          "行為と相互作用の結果。",
          "データについての自分の分析メモ、アイデア、問い。"
        ]
      },
      "pl": {
        "name": "Teoria ugruntowana: model paradygmatyczny",
        "description": "Kodowanie osiowe z paradygmatem kodowania teorii ugruntowanej: jak powstaje zjawisko, w jakich warunkach się z nim radzi i z jakimi konsekwencjami.",
        "labels": [
          "Zjawisko",
          "Warunki przyczynowe",
          "Kontekst",
          "Warunki pośredniczące",
          "Działania / interakcje",
          "Konsekwencje",
          "Notatka"
        ],
        "descriptions": [
          "Centralna idea lub zdarzenie, wokół którego skupiają się dane.",
          "Zdarzenia i okoliczności prowadzące do zjawiska.",
          "Szczególne warunki, w których zjawisko występuje.",
          "Szersze warunki ułatwiające lub ograniczające działania.",
          "Jak ludzie radzą sobie ze zjawiskiem lub na nie reagują.",
          "Rezultaty działań i interakcji.",
          "Twoja notatka analityczna, pomysł lub pytanie dotyczące danych."
        ]
      },
      "pt": {
        "name": "Grounded theory: modelo paradigmático",
        "description": "Codificação axial com o paradigma de codificação da grounded theory: como um fenômeno surge, em que condições é tratado e com quais consequências.",
        "labels": [
          "Fenômeno",
          "Condições causais",
          "Contexto",
          "Condições intervenientes",
          "Ações / interações",
          "Consequências",
          "Memorando"
        ],
        "descriptions": [
          "A ideia ou o evento central em torno do qual giram os dados.",
          "Eventos e circunstâncias que levam ao fenômeno.",
          "Condições específicas em que o fenômeno ocorre.",
          "Condições mais amplas que facilitam ou limitam as ações.",
          "Como as pessoas lidam com o fenômeno ou reagem a ele.",
          "Resultados das ações e interações.",
          "Sua própria nota analítica, ideia ou pergunta sobre os dados."
        ]
      },
      "ru": {
        "name": "Обоснованная теория: парадигмальная модель",
        "description": "Осевое кодирование по парадигме обоснованной теории: как возникает явление, в каких условиях с ним действуют и к каким последствиям это ведёт.",
        "labels": [
          "Явление",
          "Причинные условия",
          "Контекст",
          "Промежуточные условия",
          "Действия / взаимодействия",
          "Последствия",
          "Мемо"
        ],
        "descriptions": [
          "Центральная идея или событие, вокруг которого строятся данные.",
          "События и обстоятельства, ведущие к явлению.",
          "Конкретные условия, в которых возникает явление.",
          "Более общие условия, облегчающие или ограничивающие действия.",
          "Как люди справляются с явлением или реагируют на него.",
          "Результаты действий и взаимодействий.",
          "Ваша аналитическая заметка, идея или вопрос о данных."
        ]
      },
      "zh-TW": {
        "name": "紮根理論：典範模型",
        "description": "以紮根理論的編碼典範進行主軸編碼：現象如何產生、在哪些條件下被處理，以及帶來哪些後果。",
        "labels": [
          "現象",
          "因果條件",
          "情境",
          "中介條件",
          "行動 / 互動",
          "後果",
          "備忘錄"
        ],
        "descriptions": [
          "資料圍繞的核心概念或事件。",
          "導致該現象的事件和情境。",
          "現象發生的具體條件。",
          "促進或限制行動的更廣泛條件。",
          "人們如何應對或回應該現象。",
          "行動與互動的結果。",
          "你對資料的分析備忘、想法或問題。"
        ]
      }
    }
  },
  {
    "id": "pico",
    "source": "Richardson et al. (1995)",
    "colors": [
      "#7dc4ee",
      "#93d67f",
      "#b29df2",
      "#ffd966",
      "#bdbdbd",
      "#ffb26b",
      "#ff8f8f"
    ],
    "text": {
      "en": {
        "name": "Evidence Extraction: PICO",
        "description": "Extracts the core elements of empirical studies, as used in evidence-based medicine and systematic reviews.",
        "labels": [
          "Population",
          "Intervention / Exposure",
          "Comparison",
          "Outcome",
          "Study Design",
          "Effect / Result",
          "Risk of Bias"
        ],
        "descriptions": [
          "Participants or patients the study includes.",
          "Treatment, program or exposure under study.",
          "Control group or alternative the intervention is compared with.",
          "Measured outcomes and how they are measured.",
          "Type of study, such as randomized trial or cohort study.",
          "Size and direction of the effect, with its uncertainty.",
          "Weaknesses that could distort the results."
        ]
      },
      "de": {
        "name": "Evidenzextraktion: PICO",
        "description": "Erfasst die Kernelemente empirischer Studien, wie in der evidenzbasierten Medizin und in systematischen Reviews üblich.",
        "labels": [
          "Population",
          "Intervention / Exposition",
          "Vergleich",
          "Endpunkt",
          "Studiendesign",
          "Effekt / Ergebnis",
          "Verzerrungsrisiko"
        ],
        "descriptions": [
          "Teilnehmer oder Patienten, die die Studie einschließt.",
          "Behandlung, Programm oder Exposition, die untersucht wird.",
          "Kontrollgruppe oder Alternative, mit der die Intervention verglichen wird.",
          "Gemessene Endpunkte und wie sie gemessen werden.",
          "Art der Studie, etwa randomisierte Studie oder Kohortenstudie.",
          "Größe und Richtung des Effekts mit seiner Unsicherheit.",
          "Schwächen, die die Ergebnisse verzerren könnten."
        ]
      },
      "es": {
        "name": "Extracción de evidencia: PICO",
        "description": "Extrae los elementos centrales de los estudios empíricos, como se hace en la medicina basada en la evidencia y en las revisiones sistemáticas.",
        "labels": [
          "Población",
          "Intervención / exposición",
          "Comparación",
          "Resultado",
          "Diseño del estudio",
          "Efecto / resultado",
          "Riesgo de sesgo"
        ],
        "descriptions": [
          "Participantes o pacientes que incluye el estudio.",
          "Tratamiento, programa o exposición que se estudia.",
          "Grupo de control o alternativa con la que se compara la intervención.",
          "Resultados medidos y cómo se miden.",
          "Tipo de estudio, como ensayo aleatorizado o estudio de cohortes.",
          "Magnitud y dirección del efecto, con su incertidumbre.",
          "Debilidades que podrían sesgar los resultados."
        ]
      },
      "fr": {
        "name": "Extraction des données : PICO",
        "description": "Extrait les éléments essentiels des études empiriques, comme en médecine fondée sur les preuves et dans les revues systématiques.",
        "labels": [
          "Population",
          "Intervention / exposition",
          "Comparateur",
          "Critère de jugement",
          "Plan d’étude",
          "Effet / résultat",
          "Risque de biais"
        ],
        "descriptions": [
          "Participants ou patients inclus dans l’étude.",
          "Traitement, programme ou exposition étudié.",
          "Groupe témoin ou alternative à laquelle l’intervention est comparée.",
          "Critères de jugement mesurés et leur mesure.",
          "Type d’étude, comme essai randomisé ou étude de cohorte.",
          "Ampleur et sens de l’effet, avec son incertitude.",
          "Faiblesses susceptibles de fausser les résultats."
        ]
      },
      "it": {
        "name": "Estrazione delle evidenze: PICO",
        "description": "Estrae gli elementi centrali degli studi empirici, come nella medicina basata sulle evidenze e nelle revisioni sistematiche.",
        "labels": [
          "Popolazione",
          "Intervento / esposizione",
          "Confronto",
          "Esito",
          "Disegno dello studio",
          "Effetto / risultato",
          "Rischio di bias"
        ],
        "descriptions": [
          "Partecipanti o pazienti inclusi nello studio.",
          "Trattamento, programma o esposizione studiati.",
          "Gruppo di controllo o alternativa con cui si confronta l’intervento.",
          "Esiti misurati e come vengono misurati.",
          "Tipo di studio, come studio randomizzato o di coorte.",
          "Entità e direzione dell’effetto, con la sua incertezza.",
          "Debolezze che potrebbero distorcere i risultati."
        ]
      },
      "zh": {
        "name": "证据提取：PICO",
        "description": "提取实证研究的核心要素，常用于循证医学和系统性综述。",
        "labels": [
          "研究对象",
          "干预 / 暴露",
          "对照",
          "结局",
          "研究设计",
          "效应 / 结果",
          "偏倚风险"
        ],
        "descriptions": [
          "研究纳入的参与者或患者。",
          "所研究的治疗、项目或暴露。",
          "与干预进行比较的对照组或替代方案。",
          "测量的结局及其测量方式。",
          "研究类型，例如随机试验或队列研究。",
          "效应的大小和方向及其不确定性。",
          "可能使结果产生偏差的缺陷。"
        ]
      },
      "ja": {
        "name": "エビデンス抽出：PICO",
        "description": "根拠に基づく医療やシステマティックレビューで使われるように、実証研究の中核要素を抽出します。",
        "labels": [
          "対象者",
          "介入 / 曝露",
          "比較対照",
          "アウトカム",
          "研究デザイン",
          "効果 / 結果",
          "バイアスのリスク"
        ],
        "descriptions": [
          "研究に含まれる参加者や患者。",
          "研究対象の治療、プログラム、曝露。",
          "介入と比較する対照群や代替手段。",
          "測定したアウトカムとその測定方法。",
          "研究の種類（ランダム化試験、コホート研究など）。",
          "効果の大きさと方向、およびその不確かさ。",
          "結果をゆがめうる弱点。"
        ]
      },
      "pl": {
        "name": "Ekstrakcja danych: PICO",
        "description": "Wydobywa kluczowe elementy badań empirycznych, jak w medycynie opartej na dowodach i przeglądach systematycznych.",
        "labels": [
          "Populacja",
          "Interwencja / ekspozycja",
          "Porównanie",
          "Punkt końcowy",
          "Schemat badania",
          "Efekt / wynik",
          "Ryzyko błędu"
        ],
        "descriptions": [
          "Uczestnicy lub pacjenci objęci badaniem.",
          "Badane leczenie, program lub ekspozycja.",
          "Grupa kontrolna lub alternatywa, z którą porównuje się interwencję.",
          "Mierzone punkty końcowe i sposób ich pomiaru.",
          "Rodzaj badania, np. badanie randomizowane lub kohortowe.",
          "Wielkość i kierunek efektu wraz z niepewnością.",
          "Słabości, które mogą zniekształcić wyniki."
        ]
      },
      "pt": {
        "name": "Extração de evidências: PICO",
        "description": "Extrai os elementos centrais de estudos empíricos, como na medicina baseada em evidências e em revisões sistemáticas.",
        "labels": [
          "População",
          "Intervenção / exposição",
          "Comparação",
          "Desfecho",
          "Desenho do estudo",
          "Efeito / resultado",
          "Risco de viés"
        ],
        "descriptions": [
          "Participantes ou pacientes incluídos no estudo.",
          "Tratamento, programa ou exposição estudados.",
          "Grupo de controle ou alternativa com que a intervenção é comparada.",
          "Desfechos medidos e como são medidos.",
          "Tipo de estudo, como ensaio randomizado ou estudo de coorte.",
          "Tamanho e direção do efeito, com sua incerteza.",
          "Fragilidades que podem distorcer os resultados."
        ]
      },
      "ru": {
        "name": "Извлечение данных: PICO",
        "description": "Извлекает ключевые элементы эмпирических исследований, как это принято в доказательной медицине и систематических обзорах.",
        "labels": [
          "Популяция",
          "Вмешательство / воздействие",
          "Сравнение",
          "Исход",
          "Дизайн исследования",
          "Эффект / результат",
          "Риск систематической ошибки"
        ],
        "descriptions": [
          "Участники или пациенты, включённые в исследование.",
          "Изучаемое лечение, программа или воздействие.",
          "Контрольная группа или альтернатива, с которой сравнивают вмешательство.",
          "Измеряемые исходы и способ их измерения.",
          "Тип исследования, например рандомизированное или когортное.",
          "Величина и направление эффекта с его неопределённостью.",
          "Слабые места, способные исказить результаты."
        ]
      },
      "zh-TW": {
        "name": "證據擷取：PICO",
        "description": "擷取實證研究的核心要素，如實證醫學與系統性回顧中的做法。",
        "labels": [
          "研究對象",
          "介入 / 暴露",
          "對照",
          "結果指標",
          "研究設計",
          "效果 / 結果",
          "偏誤風險"
        ],
        "descriptions": [
          "研究納入的參與者或病患。",
          "所研究的治療、計畫或暴露。",
          "與介入進行比較的對照組或替代方案。",
          "測量的結果指標及其測量方式。",
          "研究類型，例如隨機試驗或世代研究。",
          "效應的大小和方向及其不確定性。",
          "可能使結果產生偏差的缺陷。"
        ]
      }
    }
  },
  {
    "id": "reading",
    "source": null,
    "colors": [
      "#ffd966",
      "#eb8fe8",
      "#93d67f",
      "#ff8f8f",
      "#ffb26b",
      "#7dc4ee",
      "#b29df2",
      "#73d9c1"
    ],
    "text": {
      "en": {
        "name": "Reading Workflow",
        "description": "An action-oriented scheme for everyday reading: what to cite, what you agree or disagree with, what to look up and what sparks your own ideas.",
        "labels": [
          "Key Point",
          "Quote to Cite",
          "Agree",
          "Disagree",
          "Question / Unclear",
          "Definition",
          "Follow Up (Reference)",
          "Own Idea"
        ],
        "descriptions": [
          "A central statement of the text.",
          "A passage you want to quote verbatim.",
          "A point you agree with.",
          "A point you doubt or disagree with.",
          "Something you do not understand or want to check.",
          "A definition of a term or concept.",
          "A source you want to read.",
          "A thought of your own that the text sparks."
        ]
      },
      "de": {
        "name": "Lese-Workflow",
        "description": "Ein handlungsorientiertes Schema für das tägliche Lesen: was du zitieren willst, wo du zustimmst oder widersprichst, was du nachschlagen willst und was eigene Ideen auslöst.",
        "labels": [
          "Kernpunkt",
          "Zum Zitieren",
          "Zustimmung",
          "Widerspruch",
          "Frage / Unklar",
          "Definition",
          "Nachverfolgen (Quelle)",
          "Eigene Idee"
        ],
        "descriptions": [
          "Eine zentrale Aussage des Textes.",
          "Eine Stelle, die du wörtlich zitieren willst.",
          "Ein Punkt, dem du zustimmst.",
          "Ein Punkt, den du bezweifelst oder ablehnst.",
          "Etwas, das du nicht verstehst oder prüfen willst.",
          "Die Definition eines Begriffs oder Konzepts.",
          "Eine Quelle, die du lesen willst.",
          "Ein eigener Gedanke, den der Text anregt."
        ]
      },
      "es": {
        "name": "Flujo de lectura",
        "description": "Un esquema orientado a la acción para la lectura diaria: qué citar, con qué estás de acuerdo o no, qué consultar y qué te inspira ideas propias.",
        "labels": [
          "Punto clave",
          "Para citar",
          "De acuerdo",
          "En desacuerdo",
          "Pregunta / poco claro",
          "Definición",
          "Revisar (referencia)",
          "Idea propia"
        ],
        "descriptions": [
          "Una afirmación central del texto.",
          "Un pasaje que quieres citar textualmente.",
          "Un punto con el que estás de acuerdo.",
          "Un punto que dudas o con el que no estás de acuerdo.",
          "Algo que no entiendes o quieres comprobar.",
          "La definición de un término o concepto.",
          "Una fuente que quieres leer.",
          "Una idea propia que el texto te sugiere."
        ]
      },
      "fr": {
        "name": "Méthode de lecture",
        "description": "Un schéma orienté vers l’action pour la lecture quotidienne : ce qu’il faut citer, ce avec quoi vous êtes d’accord ou non, ce qu’il faut vérifier et ce qui vous donne des idées.",
        "labels": [
          "Point clé",
          "À citer",
          "D’accord",
          "Pas d’accord",
          "Question / peu clair",
          "Définition",
          "À suivre (référence)",
          "Idée personnelle"
        ],
        "descriptions": [
          "Une affirmation centrale du texte.",
          "Un passage à citer mot pour mot.",
          "Un point avec lequel vous êtes d’accord.",
          "Un point dont vous doutez ou que vous contestez.",
          "Quelque chose que vous ne comprenez pas ou voulez vérifier.",
          "La définition d’un terme ou d’un concept.",
          "Une source que vous voulez lire.",
          "Une idée personnelle que le texte suscite."
        ]
      },
      "it": {
        "name": "Flusso di lettura",
        "description": "Uno schema orientato all’azione per la lettura quotidiana: cosa citare, su cosa sei d’accordo o no, cosa approfondire e cosa ti dà nuove idee.",
        "labels": [
          "Punto chiave",
          "Da citare",
          "D’accordo",
          "In disaccordo",
          "Domanda / poco chiaro",
          "Definizione",
          "Da approfondire (fonte)",
          "Idea personale"
        ],
        "descriptions": [
          "Un’affermazione centrale del testo.",
          "Un passo da citare alla lettera.",
          "Un punto su cui sei d’accordo.",
          "Un punto che metti in dubbio o non condividi.",
          "Qualcosa che non capisci o vuoi verificare.",
          "La definizione di un termine o concetto.",
          "Una fonte che vuoi leggere.",
          "Un tuo pensiero suscitato dal testo."
        ]
      },
      "zh": {
        "name": "阅读工作流",
        "description": "面向日常阅读的行动导向方案：哪些要引用、哪些同意或不同意、哪些需要查证，以及哪些引发了你自己的想法。",
        "labels": [
          "要点",
          "待引用",
          "同意",
          "不同意",
          "疑问 / 不清楚",
          "定义",
          "待追踪（参考文献）",
          "个人想法"
        ],
        "descriptions": [
          "文本的核心论点。",
          "想要逐字引用的段落。",
          "你赞同的观点。",
          "你怀疑或不赞同的观点。",
          "你不理解或想核实的内容。",
          "术语或概念的定义。",
          "你想阅读的文献。",
          "文本激发的你自己的想法。"
        ]
      },
      "ja": {
        "name": "読書ワークフロー",
        "description": "日常の読書のための行動志向のスキーム：何を引用するか、何に賛成・反対するか、何を調べるか、何が自分のアイデアにつながるか。",
        "labels": [
          "要点",
          "引用候補",
          "賛成",
          "反対",
          "疑問 / 不明点",
          "定義",
          "要追跡（文献）",
          "自分のアイデア"
        ],
        "descriptions": [
          "本文の中心的な主張。",
          "そのまま引用したい箇所。",
          "同意する点。",
          "疑問がある点や同意しない点。",
          "理解できない点や確認したい点。",
          "用語や概念の定義。",
          "読みたい文献。",
          "本文から生まれた自分の考え。"
        ]
      },
      "pl": {
        "name": "Przepływ pracy przy czytaniu",
        "description": "Schemat nastawiony na działanie do codziennego czytania: co zacytować, z czym się zgadzasz lub nie, co sprawdzić i co podsuwa własne pomysły.",
        "labels": [
          "Główna myśl",
          "Do cytowania",
          "Zgadzam się",
          "Nie zgadzam się",
          "Pytanie / niejasne",
          "Definicja",
          "Do sprawdzenia (źródło)",
          "Własny pomysł"
        ],
        "descriptions": [
          "Centralne twierdzenie tekstu.",
          "Fragment do dosłownego zacytowania.",
          "Punkt, z którym się zgadzasz.",
          "Punkt, w który wątpisz lub z którym się nie zgadzasz.",
          "Coś, czego nie rozumiesz lub chcesz sprawdzić.",
          "Definicja terminu lub pojęcia.",
          "Źródło, które chcesz przeczytać.",
          "Własna myśl, którą tekst wywołuje."
        ]
      },
      "pt": {
        "name": "Fluxo de leitura",
        "description": "Um esquema orientado à ação para a leitura diária: o que citar, com o que você concorda ou discorda, o que pesquisar e o que inspira ideias próprias.",
        "labels": [
          "Ponto-chave",
          "Citação a usar",
          "Concordo",
          "Discordo",
          "Dúvida / pouco claro",
          "Definição",
          "Acompanhar (referência)",
          "Ideia própria"
        ],
        "descriptions": [
          "Uma afirmação central do texto.",
          "Um trecho que você quer citar literalmente.",
          "Um ponto com que você concorda.",
          "Um ponto de que você duvida ou discorda.",
          "Algo que você não entende ou quer verificar.",
          "A definição de um termo ou conceito.",
          "Uma fonte que você quer ler.",
          "Uma ideia própria que o texto desperta."
        ]
      },
      "ru": {
        "name": "Рабочий процесс чтения",
        "description": "Ориентированная на действия схема для повседневного чтения: что цитировать, с чем вы согласны или не согласны, что проверить и что подсказывает собственные идеи.",
        "labels": [
          "Главная мысль",
          "Для цитирования",
          "Согласен",
          "Не согласен",
          "Вопрос / неясно",
          "Определение",
          "Проверить (источник)",
          "Своя идея"
        ],
        "descriptions": [
          "Ключевое утверждение текста.",
          "Фрагмент для дословной цитаты.",
          "Мысль, с которой вы согласны.",
          "Мысль, в которой вы сомневаетесь или с которой не согласны.",
          "То, что вам непонятно или что нужно проверить.",
          "Определение термина или понятия.",
          "Источник, который вы хотите прочитать.",
          "Собственная мысль, подсказанная текстом."
        ]
      },
      "zh-TW": {
        "name": "閱讀工作流程",
        "description": "日常閱讀的行動導向方案：要引用什麼、同意或不同意什麼、需要查證什麼，以及哪些內容激發你的想法。",
        "labels": [
          "重點",
          "待引用",
          "同意",
          "不同意",
          "疑問 / 不清楚",
          "定義",
          "待追蹤（參考文獻）",
          "個人想法"
        ],
        "descriptions": [
          "文本的核心論點。",
          "想要逐字引用的段落。",
          "你贊同的觀點。",
          "你懷疑或不贊同的觀點。",
          "你不理解或想查證的內容。",
          "術語或概念的定義。",
          "你想閱讀的文獻。",
          "文本激發的你自己的想法。"
        ]
      }
    }
  }
];

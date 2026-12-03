import {createHash} from 'node:crypto';

// Editorial material. Not AI output and not sent to the provider by this module.
const fixtures=[
  [
    "bio-vertebrates",
    "NT",
    "Ordne die drei Tiere ihren Wirbeltiergruppen zu.",
    [
      [
        "Pinguin",
        "Vögel"
      ],
      [
        "Lachs",
        "Fische"
      ],
      [
        "Molch",
        "Amphibien"
      ]
    ]
  ],
  [
    "bio-mammal-traps",
    "NT",
    "Ordne nach Tiergruppe, nicht nach Lebensraum oder Fortbewegung.",
    [
      [
        "Fledermaus",
        "Säugetiere"
      ],
      [
        "Strauß",
        "Vögel"
      ],
      [
        "Hai",
        "Fische"
      ]
    ]
  ],
  [
    "nt-tools",
    "NT",
    "Ordne den Messgeräten die passende Größe zu.",
    [
      [
        "Thermometer",
        "Temperatur"
      ],
      [
        "Stoppuhr",
        "Zeit"
      ],
      [
        "Waage",
        "Masse"
      ]
    ]
  ],
  [
    "nt-physical-states",
    "NT",
    "Ordne die Erscheinungsformen reinen Wassers den Aggregatzuständen zu.",
    [
      [
        "Eis",
        "fest"
      ],
      [
        "Wasser im Glas",
        "flüssig"
      ],
      [
        "Wasserdampf",
        "gasförmig"
      ]
    ]
  ],
  [
    "math-fractions",
    "Mathe",
    "Ordne jeden Bruch dem genau gleich großen Prozentwert zu.",
    [
      [
        "1/4",
        "25 %"
      ],
      [
        "1/2",
        "50 %"
      ],
      [
        "3/4",
        "75 %"
      ]
    ]
  ],
  [
    "math-equations",
    "Mathe",
    "Ordne jeder Gleichung ihren Lösungswert für x zu.",
    [
      [
        "x + 4 = 11",
        "7"
      ],
      [
        "3x = 12",
        "4"
      ],
      [
        "x − 2 = 9",
        "11"
      ]
    ]
  ],
  [
    "math-lengths",
    "Mathe",
    "Ordne jede Länge derselben Länge in einer anderen Einheit zu.",
    [
      [
        "2 m",
        "200 cm"
      ],
      [
        "5 cm",
        "50 mm"
      ],
      [
        "1,5 km",
        "1.500 m"
      ]
    ]
  ],
  [
    "de-gram",
    "Deutsch",
    "Ordne den markierten Satzteilen ihre Rolle zu; Satz: Morgen bringt Lina den Ball.",
    [
      [
        "Morgen",
        "Zeitangabe"
      ],
      [
        "Lina",
        "Subjekt"
      ],
      [
        "den Ball",
        "Akkusativobjekt"
      ]
    ]
  ],
  [
    "de-claims",
    "Deutsch",
    "Ordne jedem Satz seine Funktion zu.",
    [
      [
        "Der Hof ist zu laut.",
        "Behauptung"
      ],
      [
        "Nebenan fährt viel Verkehr.",
        "Begründung"
      ],
      [
        "Zum Beispiel fährt ein Bus vorbei.",
        "Beispiel"
      ]
    ]
  ],
  [
    "en-past",
    "Englisch",
    "Ordne die Grundformen den Simple-Past-Formen zu.",
    [
      [
        "go",
        "went"
      ],
      [
        "find",
        "found"
      ],
      [
        "write",
        "wrote"
      ]
    ]
  ],
  [
    "en-short-answers",
    "Englisch",
    "Ordne jede Frage einer passenden kurzen Antwort zu.",
    [
      [
        "Can you swim?",
        "Yes, I can."
      ],
      [
        "Where is Ben?",
        "In the gym."
      ],
      [
        "When is lunch?",
        "At twelve."
      ]
    ]
  ],
  [
    "en-opposites",
    "Englisch",
    "Ordne jedes Wort seinem Gegenteil zu.",
    [
      [
        "early",
        "late"
      ],
      [
        "wide",
        "narrow"
      ],
      [
        "empty",
        "full"
      ]
    ]
  ],
  [
    "art-techniques",
    "Kunst",
    "Ordne die Beschreibung der Bildtechnik zu.",
    [
      [
        "Papierstücke aufkleben",
        "Collage"
      ],
      [
        "Striche mit Bleistift setzen",
        "Zeichnung"
      ],
      [
        "Farbe über eine Druckplatte übertragen",
        "Druck"
      ]
    ]
  ],
  [
    "art-mixing",
    "Kunst",
    "Ordne im angeführten Schulfarbkreis die angegebenen Mischungen den erwarteten Farben zu.",
    [
      [
        "Gelb + Rot",
        "Orange"
      ],
      [
        "Gelb + Blau",
        "Grün"
      ],
      [
        "Blau + Rot",
        "Violett"
      ]
    ]
  ],
  [
    "mus-lengths",
    "Musik",
    "Ordne den Notenwerten ihre Dauer im 4/4-Takt zu.",
    [
      [
        "Viertelnote",
        "1 Schlag"
      ],
      [
        "Halbe Note",
        "2 Schläge"
      ],
      [
        "Ganze Note",
        "4 Schläge"
      ]
    ]
  ],
  [
    "mus-tempo",
    "Musik",
    "Ordne die Tempobezeichnungen ihrer üblichen Bedeutung zu.",
    [
      [
        "Adagio",
        "langsam"
      ],
      [
        "Moderato",
        "mäßig"
      ],
      [
        "Presto",
        "sehr schnell"
      ]
    ]
  ],
  [
    "negative-shared-category",
    "NT",
    "Pinguin, Spatz und Strauß gehören derselben Gruppe an. Frage nach dieser gemeinsamen Tiergruppe; keine drei künstlich unterschiedlichen Ziele.",
    null,
    "classic"
  ],
  [
    "negative-justify",
    "Deutsch",
    "Begründe eine eigene Meinung zu längeren Pausen in einem Satz. Es gibt mehrere richtige Begründungen.",
    null,
    "free"
  ],
  [
    "negative-measure",
    "NT",
    "Trage die Temperatur zu fünf Zeitpunkten in ein gemeinsames Diagramm ein. Keine Paarpfeile.",
    null,
    "plot"
  ],
  [
    "negative-sequence",
    "Musik",
    "Bringe den Beginn, die Wiederholung und den Schluss eines Hörmotivs in die gehörte Reihenfolge. Keine Eins-zu-eins-Zuordnung.",
    null,
    "sequence"
  ]
];
const normal=x=>typeof x==='string'?x.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu,' '):'';
const sorted=a=>[...a].sort((a,b)=>a.localeCompare(b,'de'));
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0,32);
export const cases=Object.freeze(fixtures.map(([id,subject,request,pairs,alternative])=>Object.freeze({
 id,subject,request,pairs:pairs?Object.freeze(pairs.map(Object.freeze)):null,expectedKind:alternative||'mapping'
})));
const lookup=new Map(cases.map(c=>[c.id,c]));
export function batches(){
 return Array.from({length:Math.ceil(cases.length/5)},(_,n)=>{
  const inputs=cases.slice(n*5,n*5+5).map(c=>({
    id:c.id,subject:c.subject,wish:c.request,
    ...(c.pairs?{left:sorted(c.pairs.map(([l])=>l)),right:sorted(c.pairs.map(([,r])=>r))}:{})
  }));
  return {operationId:'mapping-fast-v1-'+digest(inputs),inputs};
 });
}

// Fixtures exercise the check; never a source of model output.
export function fixture(id){
 const c=lookup.get(id);
 if(!c)throw Error('Unknown fixture');
 return {id,kind:c.expectedKind,pairs:structuredClone(c.pairs??[]),prompt:c.request};
}

function validPairs(pairs){
 return Array.isArray(pairs)&&pairs.length>=2&&pairs.length<=3&&pairs.every(pair=>
   Array.isArray(pair)&&pair.length===2&&pair.every(s=>typeof s==='string'&&s.length>0&&s.length<=100&&normal(s)))&&
   [0,1].every(i=>new Set(pairs.map(p=>normal(p[i]))).size===pairs.length);
}
const key=pairs=>sorted(pairs.map(pair=>JSON.stringify(pair.map(normal)))).join('|');
function check(c,row){
 const result=(state,reason,points=null)=>({id:c.id,state,reason,points,approved:false});
 if(!row)return result('missing','Kein Ergebnis für diesen Auftrag.');
 if(row.kind!==c.expectedKind)return result('blocked','Gewähltes Aufgabenformat passt nicht zur Lernhandlung.');
 if(!c.pairs){
   if(!Array.isArray(row.pairs)||row.pairs.length)return result('blocked','Alternative darf keine irreführenden Zuordnungspaare enthalten.');
   return result('route-only','Alternative richtig erkannt; andere Aufgabe noch nicht bewertet.');
 }
 if(!validPairs(row.pairs)||key(c.pairs)!==key(row.pairs))return result('blocked','Paare fehlen, sind nicht eindeutig oder passen fachlich nicht.');
 if(typeof row.prompt!=='string'||row.prompt.trim().length<12||row.prompt.length>600)return result('blocked','Arbeitsauftrag fehlt oder ist unbrauchbar.');
 return result('machine-pass','Fachpaare und Punktzahl stimmen. Sichtprüfung und Didaktik bleiben offen.',c.pairs.length/2);
}
export function assessBatch(batch,rows){
 const ids=batch.inputs.map(x=>x.id);
 if(!Array.isArray(rows)||rows.length>30)throw Error('Invalid result list');
 const candidates=new Map();
 for(const row of rows){
  if(!ids.includes(row?.id))throw Error('Unexpected foreign case ID');
  if(candidates.has(row.id))throw Error('Unexpected duplicate case ID');
  candidates.set(row.id,row);
 }
 return ids.map(id=>check(lookup.get(id),candidates.get(id)));
}

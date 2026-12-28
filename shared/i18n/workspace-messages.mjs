export const workspaceMessages = Object.fromEntries(Object.entries({
  'Tutorial starten': 'Start tutorial',
  'Lerne mit Coco, Remy, Emmi und Wilma den Weg zu deinem ersten Test kennen.': 'Learn how to create your first test with Coco, Remy, Emmi and Wilma.',
  'Vollständigen Titel anzeigen': 'Show full title',
  'Auftrag im Detail': 'Request details',
  'Erstellung unterbrochen': 'Creation interrupted',
  'Als geprüft markieren': 'Mark as reviewed',
  'Wartet auf deine Prüfung': 'Waiting for your review',
  'Prüfhinweis': 'Review guidance',
  '1 Erstellung braucht deine Aufmerksamkeit.': '1 creation request needs your attention.',
  'Suche und Status filtern gespeicherte Tests. Erstellungsaufträge bleiben sichtbar.': 'Search and status filter saved tests. Creation requests stay visible.',
}).map(([source, target]) => ['source:' + source, target]));

export const workspacePatterns = [{ pattern: /^(\d+) Erstellungen brauchen deine Aufmerksamkeit\.$/, replacement: '$1 creation requests need your attention.' }];

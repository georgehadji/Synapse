// Cast entries for the tests: names, Greek aliases and eras of historical and living thinkers, as input to the
// engine's name matching and era rules (resolveSpeaker, eraFacts, buildJuryVerdictMessages). Not app data:
// the app's council seats are models (CONFIG.TIERS[tier].council); Socrates' entry is personas.js.
module.exports = [
    { id: 1, name: 'Marcus Aurelius', aliases: ['Μάρκος Αυρήλιος'], era: '121-180 CE', field: 'Stoic Philosophy' },
    { id: 2, name: 'Leonardo da Vinci', aliases: ['Λεονάρντο ντα Βίντσι'], era: '1452-1519', field: 'Renaissance Polymath' },
    { id: 3, name: 'Artemisia Gentileschi', aliases: ['Αρτεμισία Τζεντιλέσκι'], era: '1593-1656', field: 'Baroque Art & Feminism' },
    { id: 4, name: 'Isaac Newton', aliases: ['Ισαάκ Νεύτων','Ισαάκ Νιούτον'], era: '1643-1727', field: 'Physics & Mathematics' },
    { id: 8, name: 'Nassim Taleb', aliases: ['Νασίμ Ταλέμπ'], era: '1960-present', field: 'Risk & Antifragility' },
    { id: 9, name: 'Elon Musk', aliases: ['Έλον Μασκ'], era: '1971-present', field: 'First Principles Thinking' },
    { id: 10, name: 'Naval Ravikant', aliases: ['Νάβαλ Ραβικάντ'], era: '1974-present', field: 'Philosophy & Wealth' },
    { id: 11, name: 'Sun Tzu', aliases: ['Σουν Τζου'], era: '544-496 BCE', field: 'Military Strategy' },
    { id: 13, name: 'Marie Curie', aliases: ['Μαρί Κιουρί','Μαρία Κιουρί'], era: '1867-1934', field: 'Physics & Chemistry' },
    { id: 16, name: 'Ada Lovelace', aliases: ['Άντα Λάβλεϊς'], era: '1815-1852', field: 'Computer Programming' },
    { id: 18, name: 'Hypatia', aliases: ['Υπατία'], era: '350-415 CE', field: 'Mathematics & Philosophy' },
    { id: 19, name: 'David Deutsch', aliases: ['Ντέιβιντ Ντόιτς'], era: '1953-present', field: 'Quantum Computing & Knowledge' },
];

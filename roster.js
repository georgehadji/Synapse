/* ============================================
   SYNAPSE roster: the thinkers a user can pick, as plain data.
   Loaded as a classic script before app.js, and with require() in Node tests.
   Each id needs a persona in personas.js and a --color-N in style.css.
   The era format matters: getThinkerEra() and SynapseEngine.eraFacts() parse it
   (BCE, CE, YYYY-YYYY, present).
   ============================================ */

const THINKERS = [
    { id: 1, name: 'Marcus Aurelius', aliases: ['Μάρκος Αυρήλιος'], era: '121-180 CE', field: 'Stoic Philosophy', color: 'var(--color-1)', quote: 'You have power over your mind - not outside events. Realize this, and you will find strength.' },
    { id: 2, name: 'Leonardo da Vinci', aliases: ['Λεονάρντο ντα Βίντσι'], era: '1452-1519', field: 'Renaissance Polymath', color: 'var(--color-2)', quote: 'Learning never exhausts the mind.' },
    { id: 3, name: 'Artemisia Gentileschi', aliases: ['Αρτεμισία Τζεντιλέσκι'], era: '1593-1656', field: 'Baroque Art & Feminism', color: 'var(--color-3)', quote: 'As long as I live, I will have control over my being.' },
    { id: 4, name: 'Isaac Newton', aliases: ['Ισαάκ Νεύτων', 'Ισαάκ Νιούτον'], era: '1643-1727', field: 'Physics & Mathematics', color: 'var(--color-4)', quote: 'If I have seen further, it is by standing on the shoulders of giants.' },
    { id: 5, name: 'Carl Jung', aliases: ['Καρλ Γιουνγκ'], era: '1875-1961', field: 'Analytical Psychology', color: 'var(--color-5)', quote: 'Until you make the unconscious conscious, it will direct your life and you will call it fate.' },
    { id: 6, name: 'Richard Feynman', aliases: ['Ρίτσαρντ Φάινμαν'], era: '1918-1988', field: 'Quantum Physics', color: 'var(--color-6)', quote: 'I would rather have questions that cannot be answered than answers that cannot be questioned.' },
    { id: 7, name: 'Charlie Munger', aliases: ['Τσάρλι Μάνγκερ'], era: '1924-2023', field: 'Investing & Mental Models', color: 'var(--color-7)', quote: 'The best thing a human being can do is to help another human being know more.' },
    { id: 8, name: 'Nassim Taleb', aliases: ['Νασίμ Ταλέμπ'], era: '1960-present', field: 'Risk & Antifragility', color: 'var(--color-8)', quote: 'The most intolerant wins: the minority rule.' },
    { id: 9, name: 'Elon Musk', aliases: ['Έλον Μασκ'], era: '1971-present', field: 'First Principles Thinking', color: 'var(--color-9)', quote: 'When something is important enough, you do it even if the odds are not in your favor.' },
    { id: 10, name: 'Naval Ravikant', aliases: ['Νάβαλ Ραβικάντ'], era: '1974-present', field: 'Philosophy & Wealth', color: 'var(--color-10)', quote: 'The best way to get what you want is to deserve what you want.' },
    { id: 11, name: 'Sun Tzu', aliases: ['Σουν Τζου'], era: '544-496 BCE', field: 'Military Strategy', color: 'var(--color-11)', quote: 'The supreme art of war is to subdue the enemy without fighting.' },
    { id: 12, name: 'Steve Jobs', aliases: ['Στιβ Τζομπς'], era: '1955-2011', field: 'Design & Innovation', color: 'var(--color-12)', quote: 'Innovation distinguishes between a leader and a follower.' },
    { id: 13, name: 'Marie Curie', aliases: ['Μαρί Κιουρί', 'Μαρία Κιουρί'], era: '1867-1934', field: 'Physics & Chemistry', color: 'var(--color-13)', quote: 'Nothing in life is to be feared, it is only to be understood.' },
    { id: 14, name: 'Alan Turing', aliases: ['Άλαν Τούρινγκ'], era: '1912-1954', field: 'Computer Science', color: 'var(--color-14)', quote: 'We can only see a short distance ahead, but we can see plenty there that needs to be done.' },
    { id: 15, name: 'Socrates', aliases: ['Σωκράτης'], era: '470-399 BCE', field: 'Socratic Method', color: 'var(--color-15)', quote: 'The unexamined life is not worth living.' },
    { id: 16, name: 'Ada Lovelace', aliases: ['Άντα Λάβλεϊς'], era: '1815-1852', field: 'Computer Programming', color: 'var(--color-16)', quote: 'The analytical engine weaves algebraic patterns just as the Jacquard loom weaves flowers and leaves.' },
    { id: 17, name: 'Buckminster Fuller', aliases: ['Μπάκμινστερ Φούλερ'], era: '1895-1983', field: 'Systems Thinking', color: 'var(--color-17)', quote: 'You never change things by fighting the existing reality. To change something, build a new model.' },
    { id: 18, name: 'Hypatia', aliases: ['Υπατία'], era: '350-415 CE', field: 'Mathematics & Philosophy', color: 'var(--color-18)', quote: 'Reserve your right to think, for even to think wrongly is better than not to think at all.' },
    { id: 19, name: 'David Deutsch', aliases: ['Ντέιβιντ Ντόιτς'], era: '1953-present', field: 'Quantum Computing & Knowledge', color: 'var(--color-19)', quote: 'Problems are inevitable. Problems are soluble.' },
];

if (typeof module !== 'undefined') module.exports = THINKERS;

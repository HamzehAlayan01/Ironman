// How to Listen to and Understand Great Music, 3rd ed. — 48 lectures. From the guidebook outlines; my own words.
import type { EraId, Lecture, Q } from "./types.ts";

const q = (q: string, o: string[], a: number, why: string): Q => ({ q, o, a, why });
const L = (n: number, era: EraId, title: string, gist: string, listen: string[], cards: [string, string][], quiz: Q[], x: Partial<Lecture> = {}): Lecture => ({
  id: `listen-${String(n).padStart(2, "0")}`, course: "listen", n, title, era, gist, listen, cards, quiz, ...x,
});

export const LISTEN: Lecture[] = [
  L(1, "early", "Music as a Mirror", "Western music mirrors its society: as the world changes, so does musical style. We'll learn vocabulary, context and specific works — and see composers as people, not statues.", ["mozart-40", "beethoven-2"], [
    ["Strictly, 'Classical' music means…", "The style of roughly 1750–1827 (Haydn, Mozart, Beethoven) — 'concert music' is the wider term."],
    ["The course's central idea?", "Music is a mirror of the society, politics, religion and ideals of its time."],
    ["The three-pronged approach?", "Build a listening vocabulary, understand historical context, study specific works."],
    ["Beethoven's sunny Second Symphony was finished in…", "1802 — the same year as the despairing Heiligenstadt Testament. Art isn't a diary."],
    ["Why 'de-pedestal' composers?", "They were people choosing music to express thoughts and feelings — not gods or idiot savants."],
  ], [
    q("The Classical era, strictly, runs…", ["1600–1750", "1750–1827", "1827–1900", "1400–1600"], 1, "From Bach's death to Beethoven's."),
    q("Beethoven's Second Symphony dates from the year of…", ["The Heiligenstadt Testament", "The Eroica", "His death", "The Ninth"], 0, "1802: despair in a letter, joy in the music."),
    q("Music as a 'mirror' means…", ["It reflects the society of its time", "It repeats itself", "It's symmetrical", "It imitates nature"], 0, "Style changes as society does."),
  ], { composers: ["beethoven", "mozart"], stories: ["heiligenstadt"] }),

  L(2, "early", "Sources: The Ancient World and the Early Church", "Four thousand years of ancient music leave about 40 fragments. The Greeks believed music shapes character (the doctrine of ethos) and mirrors the cosmos. Rome borrowed Greek music; the early Church kept singing unaccompanied chant.", ["seikilos", "verdi-traviata"], [
    ["How much ancient Greek and Roman music survives?", "About 40 fragments."],
    ["The doctrine of ethos?", "The Greek belief that music shapes character and can heal or harm."],
    ["Oldest complete surviving song?", "The Epitaph of Seikilos (about 1st century CE), carved on a tombstone."],
    ["Pythagoras' view of music?", "A microcosm of the cosmos, ruled by the same numbers."],
    ["How does art change over time, per Greenberg?", "In cycles, not as a straight line of 'progress'."],
  ], [
    q("The oldest complete surviving song?", ["Epitaph of Seikilos", "Dies irae", "Ave maris stella", "Machaut's Mass"], 0, "A drinking-song-like epitaph from the 1st century CE."),
    q("The doctrine of ethos says music…", ["Shapes character", "Is pure math", "Is only entertainment", "Must be sacred"], 0, "Music has moral power."),
    q("The early Church favored…", ["Unaccompanied chant", "Orchestras", "Instrumental dances", "Opera"], 0, "Voices, no instruments."),
  ], { stories: ["pythagoras"], terms: ["plainchant"] }),

  L(3, "early", "The Middle Ages", "Chant ruled the Dark Ages, with the Church as patron. In the High Middle Ages composed polyphony appeared — organum, and Léonin's florid organum at Notre-Dame. The 14th century's disasters bred secularism and the Ars Nova of Machaut.", ["ave-maris", "leonin-alleluia", "machaut-quant"], [
    ["Organum?", "Early polyphony: voices added to a chant melody."],
    ["Florid organum?", "Chant notes held very long while a voice above spins long, decorated lines."],
    ["Léonin's school?", "Notre-Dame in Paris — the Ars Antiqua."],
    ["The 14th century's four disasters?", "The papacy in Avignon, the Great Schism, the Black Death, the Hundred Years' War."],
    ["Machaut?", "Poet-composer of the Ars Nova; secular songs and the first complete Mass by one composer."],
  ], [
    q("Léonin worked at…", ["Notre-Dame, Paris", "St Mark's, Venice", "The Sistine Chapel", "Canterbury"], 0, "The Notre-Dame school."),
    q("The Black Death struck Europe in…", ["1347–51", "1066", "1492", "1215"], 0, "It killed perhaps a third of Europe."),
    q("Machaut belongs to the…", ["Ars Nova", "Ars Antiqua", "Baroque", "High Renaissance"], 0, "The 'new art' of the 14th century."),
  ], { terms: ["organum", "plainchant", "polyphony"], composers: ["leonin", "machaut"] }),

  L(4, "renaissance", "Introduction to the Renaissance", "Humanism — the rediscovery of ancient Greece and Rome — revived the belief that music moves souls. Composers served the words (musica reservata, word painting), and triadic harmony took shape. Josquin is the master.", ["josquin-camusette", "machaut-quant"], [
    ["Humanism?", "The 15th–16th-century rediscovery of ancient Greek and Roman culture."],
    ["Musica reservata?", "Expressive, word-serving music, 'reserved' for connoisseurs."],
    ["Word painting?", "Music depicting the text — rising on 'ascend', sighing on 'grief'."],
    ["The mid-Renaissance's greatest composer?", "Josquin des Prez (c. 1450–1521)."],
    ["Renaissance vs medieval sound?", "Fuller triads, smoother lines, voices more equal."],
  ], [
    q("Humanism rediscovered…", ["Greek and Roman culture", "Gothic architecture", "Celtic music", "Byzantine chant"], 0, "The classical past."),
    q("The leading mid-Renaissance composer?", ["Josquin", "Machaut", "Bach", "Monteverdi"], 0, "Josquin des Prez."),
    q("Word painting means…", ["Music that depicts the words", "Painting while listening", "Writing lyrics", "Ornamenting freely"], 0, "Text made audible."),
  ], { terms: ["word-painting"], composers: ["josquin"] }),

  L(5, "renaissance", "The Renaissance Mass", "Setting the Mass Ordinary was the Renaissance's great genre. Three kinds: cantus firmus, paraphrase and imitation Masses; Josquin mastered paraphrase. The Reformation and the Council of Trent pushed for clear words — and made Palestrina a legend.", ["josquin-ams", "palestrina-marcelli"], [
    ["The five sung parts of the Mass Ordinary?", "Kyrie, Gloria, Credo, Sanctus, Agnus Dei."],
    ["Cantus firmus Mass?", "Built on a borrowed melody in long notes in one voice."],
    ["Paraphrase Mass?", "A chant melody, decorated, woven through all the voices."],
    ["Imitation (parody) Mass?", "Built from all the voices of an existing polyphonic piece."],
    ["What did the Council of Trent want from church music?", "Words you can understand."],
  ], [
    q("Which is NOT part of the Mass Ordinary?", ["Kyrie", "Gloria", "Alleluia", "Agnus Dei"], 2, "The Alleluia belongs to the Proper — it changes daily."),
    q("Josquin's Missa Ave maris stella is a…", ["Paraphrase Mass", "Cantus firmus Mass", "Imitation Mass", "Requiem"], 0, "The chant flows through every voice."),
    q("The Council of Trent's worry about polyphony?", ["It hid the words", "It was too short", "Too few singers", "It used Latin"], 0, "Clarity of text."),
  ], { terms: ["mass-ordinary", "cantus-firmus", "paraphrase-mass", "imitation"], composers: ["josquin", "palestrina"], stories: ["palestrina"] }),

  L(6, "renaissance", "The Madrigal", "The madrigal — unaccompanied voices on fine poetry — was the Renaissance's laboratory for expression. De Rore, Gesualdo's wild harmony, and the English madrigal of Weelkes trace its path.", ["rore-datemi", "gesualdo-ioparto", "weelkes-vesta"], [
    ["Madrigal?", "Unaccompanied secular song for several voices on elevated poetry."],
    ["The madrigal's favorite poet?", "Petrarch."],
    ["Gesualdo's style?", "Extreme chromatic harmony, centuries ahead of its time."],
    ["As Vesta Was… (1601) honored…", "Elizabeth I, in the collection The Triumphs of Oriana."],
    ["Word painting in As Vesta?", "'Running down' runs down; 'two by two' in pairs; 'all alone' in one voice."],
  ], [
    q("Madrigals were…", ["Unaccompanied secular songs", "Sacred organ works", "Instrumental dances", "Operas"], 0, "Voices only, worldly texts."),
    q("Which madrigalist had his wife murdered?", ["Gesualdo", "Weelkes", "de Rore", "Monteverdi"], 0, "Prince Carlo Gesualdo, 1590."),
    q("As Vesta Was… honored…", ["Elizabeth I", "Henry VIII", "The Pope", "Louis XIV"], 0, "'Long live fair Oriana.'"),
  ], { terms: ["madrigal", "word-painting", "chromatic"], composers: ["gesualdo", "weelkes"], stories: ["gesualdo"] }),

  L(7, "baroque", "Introduction to the Baroque Era", "1600 to 1750: from the first surviving opera to Bach's death. Renaissance elegance gives way to emotional extravagance held in intellectual control — the age of Galileo and Newton, and of magnificence (the French overture).", ["bach-bminor", "purcell-lament", "handel-water"], [
    ["Baroque dates and markers?", "1600 (first surviving opera) to 1750 (Bach's death)."],
    ["'Baroque' originally meant…", "A misshapen pearl — at first an insult."],
    ["The Baroque duality?", "Extravagant emotion under strict intellectual control."],
    ["French overture?", "A slow, grand opening in dotted rhythms, then a fast imitative section."],
    ["Baroque 'affect'?", "One emotional state per movement, sustained."],
  ], [
    q("The Baroque era ends with the death of…", ["Bach", "Handel", "Vivaldi", "Purcell"], 0, "1750."),
    q("A French overture opens…", ["Slow, with dotted rhythms", "With a fast fugue", "With a minuet", "With a cadenza"], 0, "Royal pomp, Louis XIV style."),
    q("'Baroque' first meant…", ["A misshapen pearl", "Golden", "Church", "Dance"], 0, "From the Portuguese barroco."),
  ], { composers: ["bach", "handel", "purcell"], stories: ["handel-water"] }),

  L(8, "baroque", "Style Features of Baroque-Era Music", "A vocabulary for sound: pitch, melody, motive, theme, tune; conjunct vs disjunct; the textures. Better instruments (Cremona's violins) made purely instrumental music possible — and pushed tuning toward 12 usable keys.", ["josquin-ams", "palestrina-marcelli", "bach-brand2"], [
    ["Conjunct vs disjunct melody?", "Moves by steps vs jumps around."],
    ["Imitative polyphony?", "Voices entering one after another with the same tune."],
    ["Where were the great violins made?", "Cremona: Amati, Stradivari, Guarneri."],
    ["Basso continuo?", "A bass line plus chords filled in by harpsichord or organ — the Baroque engine."],
    ["Baroque rhythm?", "Motoric — a steady, driving pulse."],
  ], [
    q("Stradivari worked in…", ["Cremona", "Vienna", "Leipzig", "Paris"], 0, "Northern Italy."),
    q("Basso continuo is…", ["A bass instrument + keyboard chords", "A string quartet", "Brass fanfares", "A solo voice"], 0, "The Baroque foundation."),
    q("A melody that leaps around is…", ["Disjunct", "Conjunct", "Periodic", "Continuous"], 0, "Disjunct = jumps."),
  ], { terms: ["monophony", "polyphony", "homophony", "imitation", "continuo"] }),

  L(9, "baroque", "National Styles: Italy and Germany", "A composer's language shapes the melody. Vowel-rich Italian and the Catholic Church bred lyric vocal music; German, the Reformation and the chorale bred dense, contrapuntal, instrumental thinking.", ["rossini-barber", "beethoven-5", "bach-140"], [
    ["Syllabic vs melismatic?", "One note per syllable vs many notes on one syllable."],
    ["Italian style, in a word?", "Lyric: vocal, singable, melodic."],
    ["German style, in a word?", "Contrapuntal and instrumental — dense, worked-out."],
    ["What did Luther want from church music?", "Congregations singing in German — the chorale."],
    ["Rossini vs Beethoven (both 1810s)?", "Italian vocal sparkle vs German motivic struggle."],
  ], [
    q("One note per syllable is…", ["Syllabic", "Melismatic", "Neumatic", "Chromatic"], 0, "Simple text setting."),
    q("Luther wanted the congregation to…", ["Sing in German", "Stay silent", "Sing in Latin", "Play instruments"], 0, "Hence the chorale."),
    q("The Italian Baroque style emphasized…", ["Vocal lyricism", "Dense counterpoint", "Brass", "Percussion"], 0, "Song first."),
  ], { terms: ["chorale"], composers: ["rossini", "bach"] }),

  L(10, "baroque", "Fugue", "The most representative Baroque procedure: one subject, broken down and rebuilt every way possible. Exposition, restatements, episodes. Plus the tuning question — just, meantone, well-tempered — and Bach's 48 preludes and fugues.", ["bach-cminor-fugue", "handel-op6-7", "bach-wtc"], [
    ["Fugue?", "Polyphony on one subject, which enters in every voice and is then explored."],
    ["The three parts of a fugue?", "Exposition, subject restatements, episodes."],
    ["The 'answer' in a fugue?", "The subject entering again, usually on the dominant."],
    ["The Well-Tempered Clavier?", "Two books of 24 preludes and fugues, one in each major and minor key — 48 in all."],
    ["Why 'well-tempered'?", "A tuning where every key is usable."],
  ], [
    q("Bach's Well-Tempered Clavier has how many preludes and fugues in all?", ["24", "48", "12", "32"], 1, "Two books of 24."),
    q("A passage between subject entries is…", ["An episode", "The exposition", "A coda", "A ritornello"], 0, "Episodes modulate and develop."),
    q("A fugue is usually…", ["Monothematic polyphony", "Homophonic", "Ternary", "A rondo"], 0, "One subject, many voices."),
  ], { terms: ["fugue", "subject", "episode", "equal-temperament"], composers: ["bach", "handel"] }),

  L(11, "baroque", "Baroque Opera, Part 1", "Opera grew from the intermedi between acts of plays. The Florentine Camerata, inspired by Greek drama, rejected polyphony for solo singing with clear words — and around 1600 invented opera.", ["monteverdi-orfeo"], [
    ["Intermedi?", "Musical interludes between the acts of Renaissance plays — opera's ancestors."],
    ["The Florentine Camerata?", "A circle of Florentine intellectuals who wanted to revive Greek drama through solo song."],
    ["Monody?", "Solo voice with simple accompaniment — the Camerata's ideal."],
    ["The first surviving opera?", "Peri's Euridice (1600), libretto by Rinuccini."],
    ["Why solo singing?", "One voice delivers words and emotion more directly than a polyphonic choir."],
  ], [
    q("The first surviving opera?", ["Peri's Euridice", "Monteverdi's Orfeo", "Purcell's Dido", "Handel's Messiah"], 0, "1600, Florence."),
    q("The Camerata wanted…", ["Solo singing with clear words", "More counterpoint", "Instruments only", "Latin texts"], 0, "Like (they thought) Greek drama."),
    q("Opera was invented in…", ["Florence", "Vienna", "Paris", "London"], 0, "Around 1600."),
  ], { terms: ["recitative"] }),

  L(12, "baroque", "Baroque Opera, Part 2", "Recitative moves the story; Monteverdi's Orfeo (1607) is the first masterpiece. The aria emerges in the 1660s to stop time and feel. Opera goes public in Venice; Purcell's Dido is England's jewel.", ["monteverdi-orfeo", "purcell-lament"], [
    ["Recitative vs aria?", "Recitative tells the story; an aria stops to feel it."],
    ["Monteverdi's Orfeo?", "1607, Mantua — the first great opera."],
    ["The Messenger's song in Orfeo?", "Brings news of Euridice's death — recitative at its most dramatic."],
    ["The first public opera house?", "Venice, 1637."],
    ["Da capo aria?", "A – B – A, with the singer decorating the return."],
  ], [
    q("Monteverdi's Orfeo premiered…", ["1607, Mantua", "1600, Florence", "1689, London", "1637, Venice"], 0, "The first operatic masterpiece."),
    q("The first public opera house opened in…", ["Venice, 1637", "Paris", "London", "Vienna"], 0, "Opera for paying audiences."),
    q("An aria's job is…", ["Reflection on feelings", "Moving the plot", "The overture", "A dance"], 0, "Time stops."),
  ], { terms: ["recitative", "aria", "opera-seria"], composers: ["monteverdi", "purcell"] }),

  L(13, "baroque", "The Oratorio", "Oratorio — an unstaged opera on a sacred subject — began in Italy as a stand-in for opera during Lent. In England Handel made it a public sensation; Messiah has been performed continuously since 1742.", ["handel-messiah"], [
    ["Oratorio?", "An unstaged, opera-like work on a sacred subject: recitatives, arias, choruses."],
    ["Why did oratorio arise?", "Opera was banned during Lent; oratorio filled the gap."],
    ["Messiah's premiere?", "Dublin, 13 April 1742."],
    ["What sets Messiah apart?", "The only Baroque work performed continuously since its premiere."],
    ["Mass vs oratorio?", "Ritual and restraint vs drama and exuberance."],
  ], [
    q("Oratorio arose as a substitute for opera during…", ["Lent", "Christmas", "Summer", "Wartime"], 0, "No opera in Lent."),
    q("Messiah premiered in…", ["Dublin, 1742", "London, 1741", "Halle", "Rome"], 0, "For charity."),
    q("Oratorio vs opera?", ["Unstaged and sacred", "Longer", "Comic", "Always in Latin"], 0, "No costumes, sacred story."),
  ], { terms: ["oratorio"], composers: ["handel"], stories: ["messiah"] }),

  L(14, "baroque", "The Lutheran Church Cantata", "Part of the Sunday service — a musical commentary on the week's reading, the 'sermon before the sermon'. Neumeister made it operatic. Bach's Cantata 140, Wachet auf, is the model.", ["bach-140"], [
    ["The Lutheran cantata's place?", "In the Sunday service, commenting on the day's Bible reading."],
    ["Who made the cantata operatic?", "The pastor-poet Erdmann Neumeister: recitatives and arias."],
    ["Cantata 140 is based on…", "Philipp Nicolai's chorale 'Wachet auf' (1599)."],
    ["Cantata 140's famous 4th movement?", "Tenors sing the chorale against a flowing string melody."],
    ["How many Bach cantatas survive?", "About 200."],
  ], [
    q("Cantata 140 is based on a chorale by…", ["Philipp Nicolai", "Martin Luther", "Handel", "Telemann"], 0, "1599."),
    q("A Lutheran cantata was performed…", ["In the Sunday service", "In the opera house", "At court", "Only in Lent"], 0, "Weekly."),
    q("Neumeister made cantatas more…", ["Operatic", "Latin", "Instrumental", "Short"], 0, "Recitatives and arias."),
  ], { terms: ["cantata", "chorale"], composers: ["bach"] }),

  L(15, "baroque", "Passacaglia", "Instrumental music needed forms — preset processes listeners could follow without words. The first were variations over a repeating bass: passacaglia, ground bass, chaconne. Dido's Lament and Bach's organ Passacaglia.", ["purcell-lament", "bach-passacaglia", "bach-partita2"], [
    ["Musical form?", "The large-scale organization of a movement — a process listeners can follow."],
    ["Before the Baroque, what decided form?", "Mostly the words being set."],
    ["Ground bass?", "A bass line repeated over and over under changing music above."],
    ["Dido's Lament's ground?", "A slowly descending chromatic line — the lament bass."],
    ["Bach's Passacaglia in C minor?", "For organ: 20 variations on the ground, then a fugue."],
  ], [
    q("Before the Baroque, form was mostly set by…", ["The words", "Dance steps", "The ground bass", "The key"], 0, "Text came first."),
    q("Bach's Passacaglia in C minor is for…", ["Organ", "Violin", "Orchestra", "Cello"], 0, "BWV 582."),
    q("A ground bass is…", ["A repeating bass line", "A drone", "A single chord", "A tempo"], 0, "Ostinato in the bass."),
  ], { terms: ["passacaglia", "ostinato"], composers: ["purcell", "bach"] }),

  L(16, "baroque", "Ritornello Form and the Baroque Concerto", "Opera spawned overtures, suites and, indirectly, the concerto. Three kinds: orchestral, solo and concerto grosso. First movements use ritornello form — the full band's refrain framing solo episodes. Brandenburg 5.", ["bach-brand5", "vivaldi-seasons"], [
    ["The three Baroque concerto types?", "Orchestral (ripieno), solo, concerto grosso."],
    ["Concertino vs tutti?", "The small solo group vs everyone."],
    ["Usual movement plan?", "Three: fast – slow – fast."],
    ["Ritornello form?", "A recurring orchestral refrain alternating with solo episodes."],
    ["Brandenburg 5's soloists?", "Violin, flute and harpsichord — with a huge harpsichord solo before the end of movement 1."],
  ], [
    q("Brandenburg 5's concertino?", ["Violin, flute, harpsichord", "Trumpet, oboe, recorder, violin", "Two violins and cello", "Solo cello"], 0, "The harpsichord steals the show."),
    q("A high Baroque concerto's movement plan?", ["Fast – slow – fast", "Slow – fast", "Four movements", "One movement"], 0, "Three movements."),
    q("The ritornello is played by…", ["The full orchestra", "The soloist", "The continuo only", "A chorus"], 0, "The tutti refrain."),
  ], { terms: ["ritornello", "concerto-grosso", "tutti"], composers: ["bach", "vivaldi"] }),

  L(17, "classical", "The Enlightenment and an Introduction to the Classical Era", "Compare a Bach fugue with Classical music: process and complexity vs tune and studied simplicity. The Enlightenment — humanism, naturalness, a new leisured middle class — wanted music that was clear and accessible.", ["bach-cminor-fugue", "mozart-nachtmusik"], [
    ["The Classical era's bookends?", "Bach's death (1750) and Beethoven's (1827)."],
    ["Enlightenment musical ideals?", "Clarity, naturalness, accessibility."],
    ["Who drove the new taste?", "A growing middle class with leisure — concerts, amateurs, publishers."],
    ["Baroque vs Classical, in a phrase?", "Complex process vs tuneful simplicity."],
    ["Eine kleine Nachtmusik's 2nd movement shows…", "The Classical singing tune over light accompaniment."],
  ], [
    q("The Classical era ends with the death of…", ["Beethoven (1827)", "Mozart (1791)", "Haydn (1809)", "Schubert (1828)"], 0, "By convention."),
    q("Enlightenment music valued…", ["Clarity and naturalness", "Dense counterpoint", "Mysticism", "Nationalism"], 0, "Music for everyone."),
    q("Who drove demand for accessible music?", ["The middle class", "The Church", "Only aristocrats", "Guilds"], 0, "Paying audiences and amateurs."),
  ], { composers: ["mozart", "bach"] }),

  L(18, "classical", "The Viennese Classical Style, Homophony, and Cadence", "Clarity and restraint: flexible rhythm instead of motor pulse, contrasting themes inside a movement, graded dynamics, homophony. Music becomes narrative, so cadences matter. Vienna, 1770–1789, is the summit.", ["bach-brand2", "mozart-nachtmusik", "pachelbel-canon", "haydn-88"], [
    ["Classical texture?", "Mostly homophony: melody plus accompaniment."],
    ["Baroque movements tend to hold…", "One affect throughout. Classical ones contrast moods."],
    ["Classical structure is…", "Narrative (linear) — not cyclical like the Baroque."],
    ["Why cadences matter now?", "They mark the story's punctuation."],
    ["The Viennese Classical peak?", "About 1770–1789."],
  ], [
    q("Classical texture is mostly…", ["Homophony", "Polyphony", "Monophony", "Heterophony"], 0, "Melody and accompaniment."),
    q("A Baroque movement usually expresses…", ["One mood", "Many contrasting moods", "No mood", "Random moods"], 0, "One affect."),
    q("The Viennese Classical style peaked around…", ["1770–1789", "1600–1650", "1820–1850", "1900"], 0, "Haydn and Mozart in their prime."),
  ], { terms: ["homophony", "cadence"], composers: ["haydn", "mozart"] }),

  L(19, "classical", "Classical-Era Form: Theme and Variations", "Sections relate by repetition, contrast or variation. Classical theme and variations takes the Baroque variation idea but uses a tune, not a bass, as its theme — Mozart's 'Twinkle' variations.", ["mozart-twinkle"], [
    ["Three ways sections relate?", "Repetition, contrast, variation."],
    ["Classical vs Baroque variations?", "Classical varies a tune; Baroque varied a bass line."],
    ["Mozart's 'Ah, vous dirai-je, maman'?", "12 variations on the French song we know as Twinkle Twinkle."],
    ["Common variation tricks?", "Ornament the tune, change rhythm, go minor, slow down."],
    ["What stays recognizable?", "The theme's phrase structure and harmony."],
  ], [
    q("Classical variations take as their theme…", ["A tune", "A bass line", "A chord", "A rhythm"], 0, "The melody."),
    q("How many variations in Mozart's Twinkle set?", ["12", "6", "33", "24"], 0, "K. 265."),
    q("'Ah, vous dirai-je, maman' is…", ["A French song", "An English nursery rhyme", "A German hymn", "A Mozart original"], 0, "Later reused for Twinkle Twinkle."),
  ], { terms: ["variations"], composers: ["mozart"] }),

  L(20, "classical", "Classical-Era Form: Minuet and Trio, Baroque Antecedents", "French dance suites gave instrumental music binary form. Louis XIV made the minuet Europe's dance. Pair two minuets — the second for three players, the 'trio' — and you get A–B–A.", ["handel-water", "bach-brand2"], [
    ["Binary form?", "Two halves, each repeated: A A B B."],
    ["Why is it called a 'trio'?", "The second minuet was often scored for just three instruments."],
    ["Who made the minuet the dance of Europe?", "Louis XIV."],
    ["Minuet–trio–minuet is…", "Ternary form, A–B–A."],
    ["Minuet meter?", "Moderate triple."],
  ], [
    q("The trio got its name from…", ["Being scored for three instruments", "Three beats", "Three sections", "Three composers"], 0, "Lully's wind trios."),
    q("The minuet was popularized by…", ["Louis XIV", "Napoleon", "The Pope", "Maria Theresa"], 0, "Versailles."),
    q("Minuet–trio–minuet overall is…", ["Ternary", "Binary", "Rondo", "Sonata"], 0, "A–B–A."),
  ], { terms: ["binary", "ternary", "minuet-trio"] }),

  L(21, "classical", "Classical-Era Form: Minuet and Trio Form", "Classical composers expanded the minuet inside multi-movement works. Mozart's in the G-minor Symphony is stern and off-balance; Haydn's in Symphony 88 is earthy, with a bagpipe-drone trio.", ["mozart-40", "haydn-88"], [
    ["Where's the minuet in a Classical symphony?", "Usually the third movement."],
    ["Mozart 40's minuet?", "Gruff, cross-accented, hardly danceable — an abstract minuet."],
    ["Its trio?", "A gentle G-major contrast."],
    ["Haydn 88's trio?", "A rustic dance over bagpipe-like drones."],
    ["Rounded binary?", "Binary where the second half brings back the opening."],
  ], [
    q("The minuet in a four-movement Classical symphony is usually…", ["Third", "First", "Second", "Fourth"], 0, "Between slow movement and finale."),
    q("Mozart 40's minuet is…", ["Stern and syncopated", "Gentle", "Comic", "A fugue"], 0, "Expressive, not courtly."),
    q("Haydn 88's trio imitates…", ["Bagpipe drones", "Hunting horns", "Church bells", "Birdsong"], 0, "A peasant dance."),
  ], { terms: ["minuet-trio", "hemiola"], composers: ["mozart", "haydn"] }),

  L(22, "classical", "Classical-Era Form: Rondo Form", "Rondo: a theme that keeps coming home between episodes — the least formulaic Classical form. Unlike the Baroque ritornello, the theme is the star. Beethoven's Op. 49 No. 2 and Haydn's witty Symphony 88 finale.", ["beethoven-op49", "haydn-88"], [
    ["Rondo's principle?", "Periodic return of a main theme."],
    ["A typical rondo shape?", "A B A C A (or A B A C A B A)."],
    ["Rondo's medieval ancestor?", "The French rondeau."],
    ["Rondo vs ritornello?", "In rondo the theme is the point; in ritornello, the episodes."],
    ["Haydn's rondo tricks?", "False returns and surprises to play with your expectations."],
  ], [
    q("Rondo is built on…", ["A recurring theme", "A ground bass", "A fugue subject", "A tone row"], 0, "Coming home."),
    q("A typical rondo shape?", ["A B A C A", "A A B B", "A B A", "A B C D"], 0, "The theme alternates with episodes."),
    q("Haydn plays with rondo through…", ["False returns and surprises", "Extreme length", "Harsh dissonance", "Silence"], 0, "Wit."),
  ], { terms: ["rondo"], composers: ["beethoven", "haydn"] }),

  L(23, "classical", "Classical-Era Form: Sonata Form, Part 1", "Sonata form — the most complex Classical form — introduces two or more contrasting themes in contrasting keys. First, the exposition, with the finale of Mozart's G-minor Symphony.", ["mozart-40"], [
    ["'Sonata' literally means…", "'Sounded' — a played piece (cantata = sung)."],
    ["Exposition order?", "Theme 1 (tonic) → modulating bridge → theme 2 (new key) → closing."],
    ["Theme 2's key in a minor-key movement?", "Usually the relative major."],
    ["What makes sonata form special?", "At least two contrasting themes — drama built in."],
    ["Mozart's age at death?", "35 (1756–1791)."],
  ], [
    q("In a minor-key exposition, theme 2 is usually in…", ["The relative major", "The tonic", "The dominant minor", "An unrelated key"], 0, "Light against dark."),
    q("'Sonata' literally means…", ["Sounded", "Sung", "Danced", "Repeated"], 0, "A piece played."),
    q("The exposition's order?", ["Theme 1, bridge, theme 2, closing", "Development first", "Recap first", "Coda, theme 1"], 0, "Introductions."),
  ], { terms: ["sonata-form", "exposition"], composers: ["mozart"] }),

  L(24, "classical", "Classical-Era Form: Sonata Form, Part 2", "Sonata form works like opera: exposition introduces the characters, the development is the action, the recapitulation resolves it, the coda takes the bows. Mozart 40's finale again.", ["mozart-40"], [
    ["Sonata form as opera?", "Exposition = characters, development = action, recap = resolution, coda = curtain calls."],
    ["What happens in a development?", "Themes are fragmented, combined and pushed through many keys."],
    ["In the recap, theme 2 is in…", "The home key — conflict resolved."],
    ["Coda means…", "'Tail'."],
    ["Mozart 40's finale development opens with…", "A jagged unison line that leaps through almost all 12 pitches."],
  ], [
    q("In the recap, theme 2 appears in…", ["The tonic", "The dominant", "The relative major", "Any key"], 0, "Everyone comes home."),
    q("The development section…", ["Fragments and modulates", "Introduces the themes", "Ends the piece", "Repeats the exposition"], 0, "The action sequence."),
    q("'Coda' means…", ["Tail", "Head", "Bridge", "Return"], 0, "Italian for tail."),
  ], { terms: ["development", "recapitulation", "coda"], composers: ["mozart"] }),

  L(25, "classical", "Classical-Era Form: Sonata Form, Part 3", "Sonata form grew from binary dance form. Haydn's Symphony 88 and Mozart's Don Giovanni overture show more typical contrast — Haydn's wit, and Mozart sketching the opera's tragic and comic sides.", ["haydn-88", "mozart-don"], [
    ["Sonata form grew from…", "Baroque binary dance form."],
    ["Haydn's habit with theme 2?", "Often built from theme 1's material — near-monothematic."],
    ["The Don Giovanni overture's slow intro…", "Uses the music of the statue scene at the end of the opera."],
    ["The overture's fast part?", "Sonata form — the comic, energetic side of the story."],
    ["Mozart 40 vs Haydn 88?", "Mozart's contrast is extreme; Haydn's is more typical."],
  ], [
    q("Sonata form evolved from…", ["Binary dance form", "Fugue", "Ground bass", "Rondo"], 0, "Two-part dances."),
    q("The Don Giovanni overture's intro foreshadows…", ["The statue's return", "A wedding", "The catalogue aria", "A storm"], 0, "The Commendatore."),
    q("Haydn often builds theme 2 from…", ["Theme 1's material", "A folk song", "A chorale", "A new key only"], 0, "Economy and wit."),
  ], { terms: ["sonata-form", "binary"], composers: ["haydn", "mozart"], stories: ["don-overture"] }),

  L(26, "classical", "The Symphony: Music for Every Person", "The Classical symphony — four movements of distinct character — grew from the Italian opera overture and became the middle class's music. Haydn standardized it; his 'Oxford' Symphony is the model.", ["haydn-92", "haydn-88"], [
    ["The four movements?", "Fast (sonata form) – slow – minuet and trio – fast finale."],
    ["The symphony's ancestor?", "The Italian opera overture (sinfonia): fast–slow–fast."],
    ["Haydn's symphony count?", "104."],
    ["Why the 'Oxford' Symphony?", "Played when Haydn received an honorary doctorate at Oxford in 1791."],
    ["Who loved symphonies?", "The rising middle class at public concerts."],
  ], [
    q("The Classical symphony's ancestor?", ["The Italian opera overture", "The church sonata", "The madrigal", "The fugue"], 0, "Sinfonia."),
    q("How many symphonies did Haydn write?", ["104", "41", "9", "12"], 0, "Numbered ones."),
    q("The 'Oxford' Symphony is named for…", ["Haydn's honorary doctorate there", "Being written in Oxford", "A college patron", "A river"], 0, "1791."),
  ], { composers: ["haydn"], stories: ["haydn-farewell", "haydn-surprise"] }),

  L(27, "classical", "The Solo Concerto", "The concerto stages the Enlightenment individual (soloist) with — and against — the collective (orchestra). The violin family was perfected, the piano invented. Double-exposition form, with Mozart's Piano Concerto 17.", ["mozart-pc17", "haydn-c1"], [
    ["Double-exposition form?", "The orchestra presents the themes, then the soloist does it again — longer, with more."],
    ["Who invented the piano?", "Bartolomeo Cristofori, Florence, around 1700."],
    ["Mozart's piano concertos?", "27 — the summit of the genre."],
    ["Where does the cadenza come?", "Near the end of the first movement, soloist alone."],
    ["Mozart's starling?", "He bought a pet starling in 1784 that could sing the theme of K. 453's finale."],
  ], [
    q("The piano was invented by…", ["Cristofori", "Stradivari", "Broadwood", "Steinway"], 0, "Around 1700."),
    q("In double exposition, who plays the first exposition?", ["The orchestra", "The soloist", "Both together", "The continuo"], 0, "Then the soloist."),
    q("Mozart's pet that sang K. 453's tune?", ["A starling", "A parrot", "A canary", "A dog"], 0, "He noted it in his account book."),
  ], { terms: ["double-exposition", "cadenza"], composers: ["mozart"] }),

  L(28, "classical", "Classical-Era Opera, Part 1: The Rise of Opera Buffa", "By the 1730s Baroque opera seria looked elitist. Comic opera from Italy — real people, smaller casts, tunes — fit the Enlightenment. Rousseau championed Pergolesi's La serva padrona.", ["pergolesi-serva"], [
    ["Why did opera seria fall from favor?", "It seemed elitist and irrelevant to the new middle class."],
    ["Opera buffa's roots?", "The Italian commedia dell'arte."],
    ["La serva padrona (1733)?", "A maid outwits her master into marrying her — first an intermezzo between acts of a serious opera."],
    ["Rousseau's role?", "Hailed Italian comic opera in Paris (the 'Querelle des Bouffons', 1752)."],
    ["Pergolesi's age at death?", "26."],
  ], [
    q("La serva padrona was first…", ["An intermezzo inside a serious opera", "A standalone opera", "An oratorio", "A ballet"], 0, "Between acts."),
    q("Rousseau backed…", ["Italian comic opera", "French tragédie lyrique", "German singspiel", "Oratorio"], 0, "The Querelle des Bouffons."),
    q("Opera buffa characters are…", ["Ordinary people", "Gods", "Kings", "Saints"], 0, "Maids, valets, masters."),
  ], { terms: ["opera-buffa", "opera-seria"], composers: ["pergolesi"] }),

  L(29, "classical", "Classical-Era Opera, Part 2: Mozart and the Operatic Ensemble", "No one wrote ensembles like Mozart — several characters feeling different things at once, the drama never stopping. His Da Ponte operas peak with Don Giovanni, from the opening murder to the statue's revenge.", ["mozart-don"], [
    ["The Mozart–Da Ponte operas?", "The Marriage of Figaro, Don Giovanni, Così fan tutte."],
    ["What makes Mozart's ensembles great?", "Each character keeps their own music and feelings while the drama moves."],
    ["How does Don Giovanni begin?", "A failed seduction, a duel — the Commendatore is killed."],
    ["How does it end?", "The Commendatore's statue drags Giovanni down to hell."],
    ["Da Ponte's later life?", "Emigrated to America; taught Italian at Columbia College in New York."],
  ], [
    q("Which are the Mozart–Da Ponte operas?", ["Figaro, Don Giovanni, Così", "Magic Flute, Idomeneo, Tito", "Seraglio, Figaro, Flute", "Don Giovanni, Flute, Tito"], 0, "The great trilogy."),
    q("Who drags Don Giovanni to hell?", ["The Commendatore's statue", "Leporello", "Donna Elvira", "Masetto"], 0, "The stone guest."),
    q("Da Ponte ended his life…", ["In New York, teaching at Columbia", "In Vienna", "In Venice", "In London"], 0, "A remarkable second act."),
  ], { composers: ["mozart"], stories: ["don-overture", "mozart-miserere"] }),

  L(30, "classical", "The French Revolution and an Introduction to Beethoven", "Haydn's music is balanced, tuneful, restrained; Beethoven's is unpredictable and self-expressive — the sound of the French Revolution and Napoleon, shaped by a grim childhood and encroaching deafness.", ["haydn-88", "beethoven-3"], [
    ["Beethoven's birth and move?", "Born 1770 in Bonn; moved to Vienna in 1792."],
    ["Beethoven's age in 1789?", "18."],
    ["Who did he study with in Vienna?", "Haydn, briefly."],
    ["His childhood?", "Harsh — an alcoholic father pushed him as a prodigy."],
    ["When did his deafness begin?", "His late twenties."],
  ], [
    q("Beethoven moved to Vienna in…", ["1792", "1770", "1803", "1815"], 0, "Haydn taught him."),
    q("Beethoven studied briefly with…", ["Haydn", "Bach", "Wagner", "Chopin"], 0, "Not a happy match."),
    q("His hearing loss began in his…", ["Late twenties", "Childhood", "Fifties", "Forties"], 0, "By 1802 it was devastating."),
  ], { composers: ["beethoven", "haydn"], stories: ["heiligenstadt", "eroica-napoleon"] }),

  L(31, "classical", "Beethoven's Symphony No. 5, Part 1", "The Fifth (1808) is the heroic period distilled: form shaped by content, one motive everywhere, music as a dramatic story, rhythm as a character in itself. The first movement.", ["beethoven-5"], [
    ["Beethoven's heroic period?", "About 1803–1815."],
    ["The Fifth's premiere?", "22 December 1808, Vienna — the same concert as the Sixth."],
    ["The opening motive?", "Short-short-short-long — and it saturates the whole movement."],
    ["How is theme 2 announced?", "By a horn call built from the opening motive."],
    ["The recap's surprise?", "A tiny, mournful solo cadenza for oboe."],
  ], [
    q("The Fifth premiered in…", ["1808", "1824", "1800", "1814"], 0, "A four-hour concert."),
    q("Whose surprise solo appears in the recap?", ["The oboe", "The flute", "The horn", "The timpani"], 0, "A moment of grief."),
    q("Beethoven's heroic period?", ["1803–1815", "1792–1802", "1815–1827", "1785–1792"], 0, "From the Eroica on."),
  ], { terms: ["motive", "sonata-form"], composers: ["beethoven"], stories: ["fate-knocks"] }),

  L(32, "classical", "Beethoven's Symphony No. 5, Part 2", "Double variations in the slow movement; a ghostly scherzo with a fugato trio for the basses; a bridge with no break into the C-major finale, where trombones blaze — darkness to light.", ["beethoven-5"], [
    ["The 2nd movement's form?", "Double variations — two themes, alternately varied."],
    ["Scherzo means…", "'Joke'."],
    ["The scherzo's trio?", "A rumbling fugato launched by cellos and basses."],
    ["How does the finale begin?", "Straight out of the scherzo — no break — over a held timpani pulse."],
    ["The finale's surprise?", "The scherzo's ghost returns in the middle of it."],
  ], [
    q("The third movement leads into the finale…", ["Without a break", "After a pause", "Through a cadenza", "After applause"], 0, "Attacca."),
    q("The trio's fugato begins in…", ["Cellos and basses", "Flutes", "Horns", "Violins"], 0, "Lumbering and comic."),
    q("The symphony's journey?", ["C minor to C major", "C major to C minor", "G minor to G major", "Stays in C minor"], 0, "Struggle to victory."),
  ], { terms: ["scherzo", "variations"], composers: ["beethoven"] }),

  L(33, "romantic", "Introduction to Romanticism", "In the 19th century expressive content shaped form, following Beethoven's lead. Four Romantic trends: extreme emotional states, nationalism, wild nature, and the macabre and supernatural.", ["beethoven-6", "beethoven-5"], [
    ["The four Romantic trends?", "Extreme emotion, nationalism, wild nature, the macabre/supernatural."],
    ["In Romanticism, what shapes form?", "Expressive content."],
    ["Whose example launched it?", "Beethoven's self-expressive music."],
    ["Beethoven's Sixth, 4th movement?", "A storm — nature in sound."],
    ["The Enlightenment's legacy?", "Individualism, which flowers in Romantic art."],
  ], [
    q("Which is NOT one of the four Romantic trends?", ["Extreme emotion", "Nationalism", "Wild nature", "Balance and restraint"], 3, "That's Classical."),
    q("The Pastoral's 4th movement depicts…", ["A storm", "A ball", "A battle", "A wedding"], 0, "Thunder and lightning."),
    q("Romantics let ___ shape form.", ["Expressive content", "Dance steps", "Church rules", "Patrons"], 0, "Feeling first."),
  ], { composers: ["beethoven"] }),

  L(34, "romantic", "Formal Challenges and Solutions in Early Romantic Music", "Free spirits vs preset forms. Some kept Classical forms, some bent them, some invented miniatures — Schubert's lieder and Chopin's piano pieces, on new Paris pianos.", ["schubert-erlkonig", "chopin-revolutionary", "chopin-blackkey"], [
    ["Erlkönig's text?", "Goethe's ballad of a father riding with his dying son."],
    ["How many characters does the singer play?", "Four: narrator, father, son, the Erl-King."],
    ["The piano's role in Erlkönig?", "Relentless galloping triplets."],
    ["Chopin's 'Revolutionary' Étude?", "1831, written as the Polish uprising was crushed."],
    ["The 'Black Key' Étude?", "The right hand plays only black keys."],
  ], [
    q("Erlkönig's poem is by…", ["Goethe", "Schiller", "Heine", "Byron"], 0, "Schubert set it at 18."),
    q("How many characters does the singer portray?", ["Four", "Two", "One", "Three"], 0, "Narrator, father, son, Erl-King."),
    q("In the Black Key Étude the right hand plays…", ["Only black keys", "Only white keys", "Only octaves", "Only chords"], 0, "Gb major."),
  ], { terms: ["lied", "etude"], composers: ["schubert", "chopin"], stories: ["chopin-heart"] }),

  L(35, "romantic", "The Program Symphony: Berlioz's Symphonie fantastique, Part 1", "Program music gave Romantics a structure listeners could follow. Berlioz's Symphonie fantastique (1830) tells an opium dream about a beloved, tied together by one theme — the idée fixe.", ["berlioz-fantastique"], [
    ["Program symphony?", "A multi-movement symphony that tells a story."],
    ["Idée fixe?", "'Fixed idea': the beloved's theme, returning in every movement."],
    ["The five movements?", "Reveries/Passions · A Ball · Scene in the Country · March to the Scaffold · Witches' Sabbath."],
    ["The real-life spark?", "Berlioz's obsession with the actress Harriet Smithson."],
    ["Scene in the Country's sound?", "An English horn and distant oboe call to each other; at the end, only thunder from timpani answers."],
  ], [
    q("How many movements?", ["5", "4", "3", "6"], 0, "Unusual for 1830."),
    q("The second movement is…", ["A waltz at a ball", "A march", "A minuet", "A fugue"], 0, "The beloved at a ball."),
    q("The idée fixe represents…", ["The beloved", "Death", "The artist", "Nature"], 0, "Her melody haunts him."),
  ], { terms: ["program-music", "idee-fixe"], composers: ["berlioz"], stories: ["berlioz-harriet"] }),

  L(36, "romantic", "The Program Symphony: Berlioz's Symphonie fantastique, Part 2", "The idée fixe changes character as the story darkens: cut off by the guillotine in the March to the Scaffold, turned grotesque in the Witches' Sabbath with the Dies irae tolling.", ["berlioz-fantastique", "dies-irae"], [
    ["March to the Scaffold?", "He dreams he's killed his beloved and is executed."],
    ["How does the march end?", "The idée fixe is chopped off by the guillotine — then the head falls."],
    ["The beloved in the finale?", "Her theme turned cackling on a shrill E-flat clarinet."],
    ["Which chant appears in the finale?", "The Dies irae, with bells."],
    ["When was it premiered?", "1830 — three years after Beethoven's death."],
  ], [
    q("The March to the Scaffold ends with…", ["The guillotine cutting off the idée fixe", "Applause", "Church bells", "A wedding march"], 0, "A loud chord, then plucked 'head' falls."),
    q("Which chant is parodied in the finale?", ["Dies irae", "Ave Maria", "Gloria", "Te Deum"], 0, "The day of wrath."),
    q("The finale's grotesque idée fixe is played by…", ["E-flat clarinet", "Tuba", "Solo violin", "Harp"], 0, "Shrill and mocking."),
  ], { terms: ["idee-fixe", "program-music"], composers: ["berlioz"] }),

  L(37, "romantic", "19th-Century Italian Opera: Bel Canto Opera", "Italian opera was a conservative business built on star voices. Rossini was its comic genius and a master of bel canto — beautiful, agile singing — shown in Rosina's 'Una voce poco fa' from The Barber of Seville.", ["rossini-barber"], [
    ["Bel canto?", "'Beautiful singing': agility, ornament, vocal beauty first."],
    ["The Barber of Seville's premiere?", "Rome, 1816 — a flop, then a classic."],
    ["Its source?", "Beaumarchais' play — the same author as The Marriage of Figaro."],
    ["Who sings 'Una voce poco fa'?", "Rosina."],
    ["Rossini's retirement?", "After William Tell (1829), at 37 — then four decades of good food."],
  ], [
    q("The Barber of Seville's playwright?", ["Beaumarchais", "Shakespeare", "Goethe", "Molière"], 0, "Figaro's creator."),
    q("'Una voce poco fa' is sung by…", ["Rosina", "Figaro", "Almaviva", "Bartolo"], 0, "Her entrance aria."),
    q("Rossini wrote his last opera at about…", ["37", "70", "25", "50"], 0, "William Tell, 1829."),
  ], { terms: ["bel-canto", "aria"], composers: ["rossini"] }),

  L(38, "romantic", "19th-Century Italian Opera: Giuseppe Verdi", "Verdi didn't set out to innovate, but his focus on drama, character and psychology broke down the set numbers of bel canto and took Italian opera to its peak — Aida's tomb scene shows how.", ["verdi-aida"], [
    ["Verdi's breakthrough?", "Nabucco (1842)."],
    ["The three middle-period hits?", "Rigoletto, Il trovatore, La traviata (1851–53)."],
    ["Verdi's priority?", "Dramatic continuity and human character over vocal display."],
    ["Aida's premiere?", "Cairo, 1871."],
    ["Aida's last scene?", "Aida and Radamès buried alive in a tomb while Amneris prays above."],
  ], [
    q("Aida premiered in…", ["Cairo", "Milan", "Paris", "Venice"], 0, "1871."),
    q("Verdi's breakthrough opera?", ["Nabucco", "Otello", "Falstaff", "Aida"], 0, "1842."),
    q("In the final scene the lovers are…", ["Buried alive", "Exiled", "Married", "Executed"], 0, "The tomb scene."),
  ], { composers: ["verdi"] }),

  L(39, "romantic", "19th-Century German Opera: Nationalism and Experimentation", "German opera came late, because it grew from its own elements: singspiel's spoken dialogue, German legend, the supernatural and wild nature. Weber's Der Freischütz (1821) founded German Romantic opera.", ["weber-freischutz"], [
    ["Singspiel?", "German opera with spoken dialogue."],
    ["Der Freischütz's premiere?", "Berlin, 1821."],
    ["Its most famous scene?", "The Wolf's Glen: casting magic bullets with the devil Samiel at midnight."],
    ["Sturm und Drang?", "'Storm and Stress' — the late-18th-century German literary movement behind Romanticism."],
    ["German Romantic opera's ingredients?", "Legend, the supernatural, wild nature, spoken dialogue."],
  ], [
    q("Der Freischütz premiered in…", ["1821", "1791", "1865", "1842"], 0, "Berlin."),
    q("Singspiel uses…", ["Spoken dialogue", "Continuous music", "Latin", "No orchestra"], 0, "Like The Magic Flute."),
    q("The Wolf's Glen scene shows…", ["Casting magic bullets", "A wedding", "A storm at sea", "A coronation"], 0, "Supernatural horror."),
  ], { terms: ["singspiel"], composers: ["weber"] }),

  L(40, "romantic", "19th-Century German Opera: Richard Wagner", "Wagner rejected Italian and French opera for the music drama: continuous music, the orchestra as the 'inner voice of truth', and the leitmotif. Tristan und Isolde, steeped in Schopenhauer, is Romanticism's essence.", ["wagner-tristan"], [
    ["Music drama?", "Wagner's term: continuous music and drama, no set numbers."],
    ["Leitmotif?", "A short theme tied to a character, object or idea."],
    ["The orchestra's role for Wagner?", "The inner voice of truth — revealing what characters feel."],
    ["The philosopher behind Tristan?", "Arthur Schopenhauer."],
    ["Act 1's turning point?", "They drink what they think is poison — it's a love potion."],
  ], [
    q("Which philosopher shaped Tristan?", ["Schopenhauer", "Kant", "Hegel", "Nietzsche"], 0, "The will, the night, release."),
    q("In Act 1, Tristan and Isolde drink…", ["A love potion they think is death", "Wine", "Poison that kills them", "Holy water"], 0, "Brangäne swaps it."),
    q("Leitmotif means…", ["A theme tied to an idea", "A chorus", "An overture", "A dance"], 0, "'Leading motive'."),
  ], { terms: ["leitmotif"], composers: ["wagner"], stories: ["tristan-chord"] }),

  L(41, "romantic", "The Concert Overture, Part 1", "Program music grew ever more specific. The Shakespeare revival inspired Romantics — Mendelssohn's Midsummer Night's Dream overture, then Tchaikovsky, his style and Romeo and Juliet.", ["mendelssohn-midsummer", "mahler-1", "tchaik-romeo"], [
    ["Concert overture?", "A one-movement program piece for the concert hall — no opera attached."],
    ["Mendelssohn's age for the Midsummer overture?", "17 (1826)."],
    ["Its comic touch?", "Bottom's donkey braying in the strings and winds."],
    ["Mahler 1's third movement?", "'Frère Jacques' turned into a minor-key funeral march."],
    ["Who urged Tchaikovsky to write Romeo and Juliet?", "Balakirev."],
  ], [
    q("Mendelssohn wrote the Midsummer overture at…", ["17", "30", "10", "25"], 0, "Teenage genius."),
    q("Mahler 1 turns which round into a funeral march?", ["Frère Jacques", "Happy Birthday", "Twinkle Twinkle", "Greensleeves"], 0, "In minor."),
    q("Who urged Tchaikovsky to write Romeo and Juliet?", ["Balakirev", "Rimsky-Korsakov", "Rubinstein", "Brahms"], 0, "The Five's leader."),
  ], { terms: ["program-music"], composers: ["mendelssohn", "mahler", "tchaikovsky"] }),

  L(42, "romantic", "The Concert Overture, Part 2", "Romantics kept using Classical forms without losing intensity. Tchaikovsky's Romeo and Juliet is sonata form — hymn, feud, love theme, tragedy — and works as pure music and as story.", ["tchaik-romeo"], [
    ["The introduction represents…", "Friar Laurence — a chorale-like hymn."],
    ["Theme 1?", "The feud: Montagues vs Capulets, swords and cymbals."],
    ["Theme 2?", "The love theme."],
    ["The form?", "Sonata form."],
    ["The coda?", "A funeral march — then a last, transfigured love theme."],
  ], [
    q("The introduction represents…", ["Friar Laurence", "Juliet", "Mercutio", "The Prince"], 0, "A hymn."),
    q("The overall form?", ["Sonata form", "Rondo", "Variations", "Fugue"], 0, "Classical frame, Romantic fire."),
    q("The love theme is…", ["Theme 2", "The intro", "The coda only", "Theme 1"], 0, "Second theme."),
  ], { terms: ["sonata-form"], composers: ["tchaikovsky"] }),

  L(43, "romantic", "Romantic-Era Musical Nationalism", "After the failed revolutions of 1848, nationalism went into art: folk tunes, folklore. Chopin's Poland; Brahms and Liszt's Hungarian style. Liszt, the virtuoso-as-hero, and his macabre Totentanz on the Dies irae.", ["liszt-hr2", "brahms-hd5", "brahms-vc", "liszt-totentanz"], [
    ["The failed revolutions that pushed nationalism into art?", "1848."],
    ["Musical nationalism?", "Using folk music, folk-like music and folklore in concert works."],
    ["Liszt's image?", "The virtuoso as hero — even god."],
    ["Totentanz?", "Liszt's 'Dance of Death' for piano and orchestra: variations on the Dies irae."],
    ["Brahms' Violin Concerto finale?", "Hungarian-style, for his friend the violinist Joseph Joachim."],
  ], [
    q("Totentanz is built on…", ["The Dies irae", "Ave Maria", "A Hungarian song", "A waltz"], 0, "Death's chant."),
    q("Brahms wrote his Violin Concerto for…", ["Joseph Joachim", "Paganini", "Sarasate", "Clara Schumann"], 0, "His friend."),
    q("Which failed revolutions pushed nationalism into art?", ["1848", "1789", "1917", "1830"], 0, "The Spring of Nations."),
  ], { terms: ["nationalism"], composers: ["liszt", "brahms", "chopin"], stories: ["lisztomania"] }),

  L(44, "romantic", "Russian Nationalism", "Russian concert music begins with Glinka. The Five — gifted amateurs — built a Russian style from folk and church music, dodging German development. Rimsky-Korsakov became the master craftsman; his Russian Easter Overture shows it.", ["glinka-ruslan", "mussorgsky-pictures", "rimsky-easter"], [
    ["Father of Russian concert music?", "Mikhail Glinka."],
    ["The Five?", "Balakirev, Cui, Borodin, Mussorgsky, Rimsky-Korsakov."],
    ["Their day jobs?", "Borodin a chemist, Rimsky a naval officer, Cui an engineer, Mussorgsky a civil servant."],
    ["What did the Five avoid?", "German-style thematic development."],
    ["The Russian Easter Overture (1888)?", "Russian Orthodox chants woven into sonata form."],
  ], [
    q("Who was NOT one of the Five?", ["Tchaikovsky", "Borodin", "Cui", "Balakirev"], 0, "He was conservatory-trained."),
    q("Borodin's day job?", ["Chemist", "Lawyer", "Priest", "Soldier"], 0, "A respected one."),
    q("The Russian Easter Overture draws on…", ["Orthodox chants", "Folk dances", "Bach chorales", "Gypsy tunes"], 0, "Easter liturgy."),
  ], { terms: ["nationalism"], composers: ["glinka", "mussorgsky", "rimsky"], stories: ["hartmann"] }),

  L(45, "modern", "An Introduction to Early 20th-Century Modernism", "New music is always hard at first. Romantic expression escalated until composers needed extreme means — Mahler's Ninth pushes tonality to its limit. A world of accelerating change bred a new musical language.", ["liszt-totentanz", "smetana-vltava", "mahler-9"], [
    ["Why is new music hard?", "It breaks the habits our ears were trained on."],
    ["Where did modernism come from?", "The escalating demand for self-expression since Beethoven."],
    ["Mahler's Ninth?", "Pushes tonality to the edge; its first movement is often heard as a meditation on death."],
    ["Did Mahler hear his Ninth?", "No — it premiered in 1912, after his death."],
    ["The new century's backdrop?", "Rapid change in technology, science and thought."],
  ], [
    q("Mahler heard his Ninth performed…", ["Never", "Once", "At its premiere", "Twice"], 0, "He died in 1911."),
    q("Modernism grew from…", ["Ever more extreme expression", "Church rules", "Dance fashion", "Patron demands"], 0, "Romanticism pushed to the limit."),
    q("Extreme expression required…", ["New musical means", "Smaller orchestras", "Simpler forms", "Silence"], 0, "A new language."),
  ], { composers: ["mahler", "smetana", "liszt"], stories: ["smetana-deaf"] }),

  L(46, "modern", "Early 20th-Century Modernism: Claude Debussy", "The big break with tradition came from Debussy: French color and nuance, timbre as a theme, scales outside major and minor, harmony that floats — time suspended. Nuages shows it all.", ["debussy-nuages", "debussy-lamer"], [
    ["Debussy's influences?", "Wagner (to react against), Mussorgsky, the Javanese gamelan, Symbolist poets and painters."],
    ["Timbre for Debussy?", "As important as melody — a theme in itself."],
    ["Nuages' lonely call?", "An English horn motive that keeps returning."],
    ["The flute and harp in Nuages?", "A pentatonic melody in unison — an exotic, gamelan-like color."],
    ["Did Debussy like 'Impressionist'?", "No — he disliked the label."],
  ], [
    q("Debussy heard a gamelan at…", ["The 1889 Paris Exposition", "A trip to Java", "A London concert", "Vienna"], 0, "It stayed with him."),
    q("Nuages' recurring call is played by…", ["English horn", "Trumpet", "Tuba", "Solo violin"], 0, "Over drifting woodwinds."),
    q("Debussy treats time as…", ["Suspended, floating", "Driving", "Strictly motoric", "Ever faster"], 0, "Clouds, not a march."),
  ], { terms: ["whole-tone", "pentatonic"], composers: ["debussy"], stories: ["debussy-gamelan"] }),

  L(47, "modern", "Early 20th-Century Modernism: Igor Stravinsky", "Stravinsky took Debussy's pedals and ostinatos further, with webs of interlocking lines and driving, asymmetrical rhythm. 'What Debussy did for timbre, Stravinsky did for rhythm' — The Rite of Spring.", ["stravinsky-firebird", "stravinsky-rite"], [
    ["Stravinsky's teacher?", "Rimsky-Korsakov."],
    ["Who commissioned his ballets?", "Sergei Diaghilev's Ballets Russes."],
    ["The early ballets?", "The Firebird (1910), Petrushka (1911), The Rite of Spring (1913)."],
    ["The Augurs of Spring?", "One pounding chord with accents landing in unpredictable places."],
    ["The Sacrificial Dance?", "Meters change almost every bar."],
  ], [
    q("The Rite of Spring premiered…", ["1913, Paris", "1910, St Petersburg", "1920, New York", "1911, London"], 0, "Riot night."),
    q("Stravinsky's teacher?", ["Rimsky-Korsakov", "Tchaikovsky", "Debussy", "Ravel"], 0, "Private lessons."),
    q("The impresario behind the Ballets Russes?", ["Diaghilev", "Nijinsky", "Monteux", "Cocteau"], 0, "Nijinsky was the dancer."),
  ], { terms: ["ostinato", "additive"], composers: ["stravinsky"], stories: ["rite-riot"] }),

  L(48, "modern", "Early 20th-Century Modernism: Arnold Schönberg", "Schoenberg saw himself as the next step in the German tradition, not a revolutionary. To 'emancipate dissonance' he left tonality behind — Pierrot lunaire (1912), strange and beautiful.", ["schoenberg-pierrot"], [
    ["'Emancipation of dissonance'?", "Schoenberg's phrase: dissonance freed from having to resolve."],
    ["Free atonality?", "Music with no tonal center and no system — his period around 1908–1920."],
    ["Pierrot lunaire's shape?", "21 short melodramas — three groups of seven."],
    ["Sprechstimme?", "Speech-song: pitched speaking."],
    ["What came next?", "The twelve-tone method (1920s)."],
  ], [
    q("How many pieces in Pierrot lunaire?", ["21", "12", "7", "24"], 0, "3 × 7."),
    q("Sprechstimme is…", ["Speech-song", "Whispering", "Falsetto", "Humming"], 0, "Between speech and song."),
    q("Schoenberg later invented…", ["The twelve-tone method", "Minimalism", "Jazz harmony", "Electronic music"], 0, "Serialism."),
  ], { terms: ["atonality", "sprechstimme"], composers: ["schoenberg"], stories: ["schoenberg-13"] }),
];

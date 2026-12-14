// The 30 Greatest Orchestral Works — 32 lectures. Written from general knowledge of the works (no guidebook);
// Greenberg's own asides come from listening. Lecture 32's list is mine, labelled as such.
import type { EraId, Lecture, Q } from "./types.ts";

const q = (q: string, o: string[], a: number, why: string): Q => ({ q, o, a, why });
const L = (n: number, era: EraId, title: string, gist: string, listen: string[], cards: [string, string][], quiz: Q[], x: Partial<Lecture> = {}): Lecture => ({
  id: `orch-${String(n).padStart(2, "0")}`, course: "orch", n, title, era, gist, listen, cards, quiz, ...x,
});

export const ORCH: Lecture[] = [
  L(1, "baroque", "Game Plan and Preliminaries", "Thirty orchestral works from the 1720s to the 1950s — chosen for their staying power and influence, heard in their contexts. First, the orchestra itself and how it grew.", [], [
    ["Where did the orchestra begin?", "In the 17th-century opera house."],
    ["The orchestra's four sections?", "Strings, woodwinds, brass, percussion."],
    ["When did the baton conductor become central?", "In the 19th century — Mendelssohn, Berlioz, Wagner."],
    ["What makes a work 'great' here?", "Staying power, influence and how deeply it rewards listening."],
  ], [
    q("The professional conductor became central in the…", ["19th century", "16th century", "17th century", "20th century"], 0, "As orchestras and scores grew."),
    q("The orchestra grew out of…", ["The opera house", "The church choir", "Military bands", "Folk ensembles"], 0, "17th-century Italy."),
  ]),

  L(2, "baroque", "Vivaldi: The Four Seasons", "Four violin concertos, published in 1725, each paired with a sonnet. Ritornello form meets tone painting: birdsong, storms, a barking dog, teeth chattering on ice.", ["vivaldi-seasons"], [
    ["The Four Seasons are…", "Four violin concertos — each three movements, each with a sonnet."],
    ["Published in…", "1725, in his Op. 8, 'The Contest between Harmony and Invention'."],
    ["Spring's slow movement dog?", "The violas bark under the sleeping goatherd."],
    ["Summer's finale?", "A violent storm."],
    ["Who wrote the sonnets?", "Possibly Vivaldi himself."],
  ], [
    q("The Four Seasons are…", ["Four violin concertos", "One symphony", "Four sonatas", "An opera"], 0, "Twelve movements."),
    q("In Spring's slow movement the barking dog is played by…", ["Violas", "Cellos", "Harpsichord", "Bassoon"], 0, "A repeated two-note bark."),
    q("They were published in…", ["Op. 8, 1725", "Op. 3, 1711", "After his death", "1750"], 0, "Il cimento dell'armonia e dell'inventione."),
  ], { terms: ["ritornello", "program-music"], composers: ["vivaldi"], stories: ["vivaldi"] }),

  L(3, "baroque", "Bach: Brandenburg Concerto No. 2", "Six concertos Bach sent in 1721 to the Margrave of Brandenburg. No. 2's soloists — trumpet, recorder, oboe, violin — with a stratospheric trumpet part. Its first movement flies on the Voyager Golden Record.", ["bach-brand2"], [
    ["Who received the Brandenburg Concertos?", "Christian Ludwig, Margrave of Brandenburg, in 1721."],
    ["No. 2's soloists?", "Trumpet, recorder, oboe, violin."],
    ["Why is the trumpet part famous?", "It sits extremely high — one of the hardest in the repertoire."],
    ["What happens in the slow movement?", "The trumpet drops out — recorder, oboe and violin alone."],
    ["Where is movement 1 now?", "On the Voyager Golden Record, leaving the solar system."],
  ], [
    q("Who received the Brandenburgs?", ["Margrave Christian Ludwig", "Frederick the Great", "The Duke of Weimar", "King George I"], 0, "As a job application, in effect."),
    q("Brandenburg 2's soloists?", ["Trumpet, recorder, oboe, violin", "Violin, flute, harpsichord", "Two horns, oboe", "Three violins"], 0, "A mixed concertino."),
    q("In the slow movement the trumpet…", ["Rests", "Plays the melody", "Plays muted", "Plays a cadenza"], 0, "Too loud for intimacy."),
  ], { terms: ["concerto-grosso", "ritornello"], composers: ["bach"] }),

  L(4, "baroque", "Bach: Violin Concerto in E Major", "One of two surviving solo violin concertos by Bach. A first movement shaped A–B–A, a slow movement over a repeating bass, a dancing rondeau finale.", ["bach-vc-e"], [
    ["Bach's surviving solo violin concertos?", "Two — A minor and E major (plus the Double Concerto)."],
    ["The first movement's shape?", "A–B–A, da capo — like an aria."],
    ["The slow movement?", "A song over a repeating bass line, in C-sharp minor."],
    ["The finale?", "A rondeau — a dance whose refrain keeps returning."],
  ], [
    q("How many solo violin concertos by Bach survive?", ["2", "6", "12", "1"], 0, "A minor and E major."),
    q("The first movement is shaped…", ["A–B–A", "As sonata form", "As variations", "As a fugue"], 0, "Da capo."),
    q("The slow movement is in…", ["C-sharp minor", "E major", "A minor", "D minor"], 0, "The relative minor."),
  ], { terms: ["ritornello", "passacaglia", "rondo"], composers: ["bach"] }),

  L(5, "classical", "Haydn: Symphony No. 104", "Haydn's last symphony, 1795, for London audiences brought by the impresario Salomon. A grave D-minor introduction, D-major wit, and a finale over a folk-like drone.", ["haydn-104"], [
    ["Who brought Haydn to London?", "The violinist-impresario Johann Peter Salomon."],
    ["How many 'London' symphonies?", "Twelve: Nos. 93–104."],
    ["No. 104's opening?", "A solemn D-minor introduction, then D major."],
    ["The finale?", "A folk-like tune over a bagpipe-style drone."],
  ], [
    q("Who brought Haydn to London?", ["Salomon", "Handel", "Esterházy", "Mozart"], 0, "1791 and 1794."),
    q("Symphony 104 premiered…", ["1795, London", "1791, Oxford", "1809, Vienna", "1788, Paris"], 0, "His farewell to the genre."),
    q("How many London symphonies?", ["12", "6", "104", "4"], 0, "93–104."),
  ], { composers: ["haydn"], stories: ["haydn-surprise"] }),

  L(6, "classical", "Mozart: Piano Concerto No. 24 in C Minor", "1786, written alongside The Marriage of Figaro. Mozart's darkest concerto: his biggest orchestra (oboes and clarinets), a first movement in triple meter, a variation finale that stays in minor.", ["mozart-pc24"], [
    ["Mozart's minor-key piano concertos?", "Two: No. 20 (D minor) and No. 24 (C minor)."],
    ["What's unusual in its scoring?", "Both oboes and clarinets — his largest concerto orchestra."],
    ["The first movement's meter?", "Triple (3/4) — rare for a concerto first movement."],
    ["The finale?", "Variations — ending in C minor, no happy turn."],
  ], [
    q("Mozart's two minor-key piano concertos?", ["Nos. 20 and 24", "Nos. 21 and 23", "Nos. 17 and 27", "Nos. 9 and 25"], 0, "D minor, C minor."),
    q("K. 491's finale is…", ["Theme and variations", "A rondo", "Sonata form", "A fugue"], 0, "Dark variations."),
    q("It ends in…", ["C minor", "C major", "E-flat major", "G major"], 0, "No sunrise."),
  ], { terms: ["double-exposition", "variations"], composers: ["mozart"] }),

  L(7, "classical", "Mozart: Symphony in C Major, 'Jupiter'", "Mozart's last symphony (1788), one of three written in about six weeks. The nickname isn't his. The finale combines five themes at once in a blaze of counterpoint.", ["mozart-jupiter"], [
    ["Mozart's last three symphonies?", "Nos. 39, 40, 41 — written in about six weeks in summer 1788."],
    ["Where does 'Jupiter' come from?", "Not Mozart — probably the impresario Salomon, later."],
    ["The finale's motto?", "Four notes: C–D–F–E."],
    ["The finale's coda?", "Five themes sounding together in invertible counterpoint."],
  ], [
    q("The Jupiter's finale famously…", ["Combines five themes at once", "Quotes Beethoven", "Is a waltz", "Ends softly"], 0, "Counterpoint as celebration."),
    q("The nickname came from…", ["Others, probably Salomon", "Mozart", "Haydn", "Mozart's father"], 0, "It stuck."),
    q("Mozart's last three symphonies took about…", ["Six weeks", "A year", "Three years", "Two days"], 0, "Summer 1788."),
  ], { terms: ["fugue", "coda"], composers: ["mozart"] }),

  L(8, "classical", "Beethoven: Symphony No. 3", "The Eroica (1803–04) blew up the symphony: twice the usual length, a funeral march, a horn that 'enters too early', and a finale of variations on a theme from his Prometheus ballet.", ["beethoven-3"], [
    ["The Eroica's second movement?", "A funeral march in C minor."],
    ["The 'mistake' before the recapitulation?", "A horn enters with the theme two bars early — on purpose."],
    ["The finale's theme comes from…", "His ballet The Creatures of Prometheus."],
    ["The title page dedication?", "'To celebrate the memory of a great man' — after Napoleon was struck out."],
    ["Its scale?", "About 50 minutes — far longer than any symphony before it."],
  ], [
    q("The Eroica's second movement is…", ["A funeral march", "A scherzo", "A minuet", "Variations"], 0, "Marcia funebre."),
    q("The finale's theme comes from…", ["His Prometheus ballet", "A folk song", "Mozart", "Haydn"], 0, "He loved that tune."),
    q("Who enters 'too early' before the recap?", ["A horn", "A trumpet", "The oboe", "Timpani"], 0, "A deliberate shock."),
  ], { terms: ["variations", "development"], composers: ["beethoven"], stories: ["eroica-napoleon"] }),

  L(9, "classical", "Beethoven: Piano Concerto No. 4", "Beethoven opens with the piano alone, softly — unheard of. In the slow movement gentle piano tames a harsh orchestra (heard by later writers as Orpheus and the Furies). Premiered at his marathon 1808 concert.", ["beethoven-pc4"], [
    ["How does it begin?", "The piano alone, quietly — before the orchestra."],
    ["The slow movement?", "A dialogue: stern unison strings vs a pleading piano, which wins them over."],
    ["Orpheus and the Furies?", "A 19th-century image for that slow movement."],
    ["Its public premiere?", "22 December 1808 — the concert that also premiered Symphonies 5 and 6."],
    ["Beethoven as soloist?", "This was his last appearance as a concerto soloist."],
  ], [
    q("Piano Concerto 4 opens with…", ["Piano alone, softly", "Full orchestra", "A cadenza", "Timpani"], 0, "A quiet revolution."),
    q("The slow movement is often heard as…", ["Orpheus taming the Furies", "A storm", "A dance", "A hunt"], 0, "Gentleness wins."),
    q("Its public premiere also premiered…", ["Symphonies 5 and 6", "The Ninth", "Fidelio", "The Eroica"], 0, "Four hours, freezing hall."),
  ], { terms: ["double-exposition", "cadenza"], composers: ["beethoven"] }),

  L(10, "classical", "Beethoven: Symphony No. 9", "1824: a symphony that ends with voices singing Schiller's 'Ode to Joy'. The scherzo comes second, the slow movement third; the finale rejects the earlier movements one by one before joy arrives.", ["beethoven-9"], [
    ["The Ninth's premiere?", "7 May 1824, Vienna."],
    ["The finale's text?", "Schiller's 'An die Freude' (Ode to Joy)."],
    ["Who rejects the earlier themes?", "Cellos and basses, in an instrumental recitative."],
    ["The baritone's first words?", "'O friends, not these tones!' — Beethoven's own words."],
    ["Today's role?", "The anthem of Europe (Council of Europe, then the EU)."],
  ], [
    q("The finale sets words by…", ["Schiller", "Goethe", "Beethoven only", "Heine"], 0, "With Beethoven's added opening."),
    q("Who rejects the earlier themes?", ["Cellos and basses", "Trumpets", "The chorus", "The soprano"], 0, "Recitative without words."),
    q("The Ninth premiered in…", ["1824", "1808", "1827", "1815"], 0, "Beethoven conducted beside the real conductor."),
  ], { terms: ["scherzo", "recitative"], composers: ["beethoven"], stories: ["ninth-applause"] }),

  L(11, "romantic", "Schubert: Symphony No. 9", "The 'Great' C major (1825–26) was never played in Schubert's lifetime. Schumann found it in 1838 and Mendelssohn premiered it in Leipzig in 1839. Schumann praised its 'heavenly length'.", ["schubert-9"], [
    ["Who found the Great C major?", "Robert Schumann, in 1838, at Schubert's brother's home."],
    ["Who premiered it?", "Mendelssohn, Leipzig, 1839."],
    ["Schumann's famous phrase?", "'Heavenly length'."],
    ["How does it open?", "With a solo horn melody."],
  ], [
    q("Who found the 'Great' C major?", ["Schumann", "Brahms", "Liszt", "Mendelssohn"], 0, "Then Mendelssohn conducted it."),
    q("It premiered…", ["1839, Leipzig", "1828, Vienna", "1826, Graz", "1850, Paris"], 0, "Eleven years after Schubert died."),
    q("'Heavenly length' was said by…", ["Schumann", "Brahms", "Wagner", "Beethoven"], 0, "Admiringly."),
  ], { composers: ["schubert", "schumann", "mendelssohn"], stories: ["schubert-torch"] }),

  L(12, "romantic", "Mendelssohn: 'Italian' Symphony", "Sunlight from Mendelssohn's 1830–31 Italian trip, premiered in London in 1833. A pilgrims' procession in the middle, and a finale of whirling Italian saltarello — in minor.", ["mendelssohn-italian"], [
    ["What inspired the Italian Symphony?", "Mendelssohn's travels in Italy, 1830–31."],
    ["Where was it premiered?", "London, 1833."],
    ["The finale's dance?", "A saltarello (with tarantella flavor)."],
    ["Its key journey?", "Starts in A major, ends in A minor."],
    ["Was Mendelssohn happy with it?", "No — he kept revising and never published it."],
  ], [
    q("The finale's dance?", ["Saltarello", "Waltz", "Polonaise", "Minuet"], 0, "Fast Roman leaping dance."),
    q("It begins in A major and ends in…", ["A minor", "A major", "D major", "E major"], 0, "Unusual."),
    q("It premiered in…", ["London", "Rome", "Leipzig", "Berlin"], 0, "Philharmonic Society, 1833."),
  ], { composers: ["mendelssohn"] }),

  L(13, "romantic", "Schumann: Symphony No. 3", "The 'Rhenish' (1850), written after Schumann moved to Düsseldorf: five movements of Rhineland life, with a solemn fourth movement inspired by Cologne Cathedral.", ["schumann-3"], [
    ["How many movements?", "Five."],
    ["The 4th movement's inspiration?", "Cologne Cathedral — solemn, with trombones."],
    ["Where was Schumann living?", "Düsseldorf, as music director."],
    ["Numbered 3 but…", "The last symphony he composed (No. 4 was a revision of an earlier one)."],
  ], [
    q("How many movements?", ["5", "4", "3", "6"], 0, "An extra 'cathedral' movement."),
    q("The 4th movement was inspired by…", ["Cologne Cathedral", "A storm", "Clara's birthday", "A carnival"], 0, "A ceremony there."),
    q("He wrote it after moving to…", ["Düsseldorf", "Leipzig", "Vienna", "Dresden"], 0, "1850."),
  ], { composers: ["schumann"], stories: ["clara"] }),

  L(14, "romantic", "Brahms: Symphony No. 4", "Brahms' last symphony (1885): Romantic heart, Classical form, Baroque roots. The finale is a passacaglia — 30 variations on an 8-bar theme adapted from a Bach cantata.", ["brahms-4"], [
    ["The finale's form?", "A passacaglia: 30 variations and a coda on an 8-bar theme."],
    ["Where does that theme come from?", "Adapted from the chaconne of Bach's Cantata 150."],
    ["How does the first movement open?", "A melody made of falling thirds."],
    ["The third movement's color?", "A triangle — rare for Brahms."],
    ["Its premiere?", "Meiningen, 1885."],
  ], [
    q("The finale is…", ["A passacaglia", "A rondo", "A fugue", "Sonata form"], 0, "Baroque form, Romantic power."),
    q("The finale's theme comes from…", ["A Bach cantata", "A folk song", "Beethoven", "Handel"], 0, "Cantata 150."),
    q("How many variations?", ["30", "12", "8", "25"], 0, "Plus coda."),
  ], { terms: ["passacaglia", "variations"], composers: ["brahms"], stories: ["brahms-giant"] }),

  L(15, "romantic", "Brahms: Violin Concerto", "Written in 1878 for Joseph Joachim, who premiered it on 1 January 1879. Symphonic weight, an oboe that sings the slow movement's melody, a Hungarian finale.", ["brahms-vc"], [
    ["Written for…", "Joseph Joachim."],
    ["Its premiere?", "1 January 1879, Leipzig."],
    ["The slow movement's melody belongs first to…", "The oboe."],
    ["The finale's flavor?", "Hungarian — a nod to Joachim."],
    ["The usual first-movement cadenza?", "Joachim's."],
  ], [
    q("The slow movement's melody is first played by…", ["The oboe", "The violin", "The horn", "The flute"], 0, "The soloist waits."),
    q("It premiered on…", ["1 January 1879", "1 May 1878", "1885", "1868"], 0, "Leipzig."),
    q("The standard cadenza is by…", ["Joachim", "Brahms", "Heifetz", "Kreisler"], 0, "Brahms left it to him."),
  ], { terms: ["cadenza"], composers: ["brahms"] }),

  L(16, "romantic", "Tchaikovsky: Symphony No. 4", "1877–78, the year of Tchaikovsky's disastrous marriage, dedicated to his patron von Meck. A brass 'Fate' fanfare, a scherzo played entirely pizzicato, a finale built on a Russian folk song.", ["tchaik-4"], [
    ["The opening brass fanfare?", "Tchaikovsky called it Fate."],
    ["The third movement's trick?", "Strings play it entirely pizzicato."],
    ["The finale's folk song?", "'In the field stood a birch tree'."],
    ["Dedicated to…", "Nadezhda von Meck — 'my best friend'."],
  ], [
    q("In the third movement the strings play…", ["Entirely pizzicato", "Muted", "Col legno", "Tremolo"], 0, "A plucked scherzo."),
    q("The finale quotes…", ["'In the field stood a birch tree'", "The Volga Boatmen", "The tsar's anthem", "Dies irae"], 0, "A folk song."),
    q("It's dedicated to…", ["Nadezhda von Meck", "Anton Rubinstein", "His wife", "Balakirev"], 0, "His secret patron."),
  ], { composers: ["tchaikovsky"], stories: ["tchaik-meck"] }),

  L(17, "romantic", "Tchaikovsky: Violin Concerto", "Written in 1878 in Switzerland with the young violinist Kotek; called unplayable by Leopold Auer; premiered by Brodsky in Vienna in 1881 to a famous savaging by Hanslick. Now a cornerstone.", ["tchaik-vc"], [
    ["Where was it written?", "Clarens, Switzerland, 1878."],
    ["Who called it unplayable?", "Leopold Auer."],
    ["Who premiered it?", "Adolph Brodsky, Vienna, 1881."],
    ["The slow movement?", "A Canzonetta — a little song."],
  ], [
    q("Who premiered it?", ["Brodsky", "Auer", "Kotek", "Joachim"], 0, "Vienna, 1881."),
    q("Which critic savaged it?", ["Hanslick", "Shaw", "Schumann", "Berlioz"], 0, "'Stinks to the ear.'"),
    q("The slow movement is titled…", ["Canzonetta", "Romanza", "Elegia", "Adagio"], 0, "A small song."),
  ], { composers: ["tchaikovsky"], stories: ["hanslick"] }),

  L(18, "romantic", "Smetana: Má vlast", "'My Homeland': six symphonic poems (1874–79), mostly written after Smetana went deaf. Vltava follows the river from two springs to Prague; the last two use the Hussite chorale.", ["smetana-vltava"], [
    ["Má vlast is…", "A cycle of six symphonic poems."],
    ["Vltava's opening?", "Two springs — two flutes — joining into a river."],
    ["What does the river pass?", "A hunt, a peasant wedding, moonlit nymphs, the St John's rapids, Prague."],
    ["The last two poems' tune?", "The Hussite chorale 'Ye Who Are Warriors of God'."],
    ["Smetana's condition?", "Deaf from 1874."],
  ], [
    q("Vltava opens with…", ["Two springs (flutes)", "A storm", "A castle", "A wedding"], 0, "The river's source."),
    q("Má vlast contains…", ["6 symphonic poems", "4", "9", "3"], 0, "Vltava is the second."),
    q("The last two poems use…", ["The Hussite chorale", "The Czech anthem", "Dies irae", "A waltz"], 0, "Bohemian history."),
  ], { terms: ["symphonic-poem", "nationalism"], composers: ["smetana"], stories: ["smetana-deaf"] }),

  L(19, "romantic", "Dvořák: Symphony No. 8", "Written in 1889 at his country home, Vysoká: Bohemian sunlight in a Brahmsian frame. A minor-key opening melody, birdcall flutes, a waltz-like third movement and a trumpet fanfare launching variations.", ["dvorak-8"], [
    ["Where was it written?", "Vysoká, Dvořák's summer home, 1889."],
    ["How does it begin?", "A warm G-minor melody in the low strings, before a flute's bird-like G-major theme."],
    ["The finale's opening?", "A trumpet fanfare."],
    ["The finale's form?", "Variations."],
  ], [
    q("The finale opens with…", ["A trumpet fanfare", "A fugue", "Timpani alone", "A chorale"], 0, "A call to the dance."),
    q("The finale's form?", ["Variations", "Rondo", "Sonata", "Passacaglia"], 0, "Theme and variations."),
    q("It was written at…", ["Vysoká", "New York", "Vienna", "London"], 0, "The Czech countryside."),
  ], { terms: ["variations", "nationalism"], composers: ["dvorak"] }),

  L(20, "romantic", "Dvořák: Concerto for Cello", "Your concerto. Written in New York (1894–95), partly sparked by Victor Herbert's cello concerto; its ending rewritten after the death of Josefina, his first love. Brahms reportedly wished he'd known a cello concerto could sound like this.", ["dvorak-cello"], [
    ["Where was it written?", "New York, 1894–95."],
    ["What sparked it?", "Hearing Victor Herbert's Second Cello Concerto."],
    ["Who premiered it?", "Leo Stern, London, 1896."],
    ["Why the tender ending?", "After Josefina's death Dvořák rewrote it to quote a song she loved."],
    ["Brahms' reaction?", "Reportedly: had he known one could write a cello concerto like this, he'd have written one long ago."],
  ], [
    q("Who premiered it?", ["Leo Stern", "Hanuš Wihan", "Pablo Casals", "Rostropovich"], 0, "London, 1896."),
    q("Dvořák was spurred by hearing…", ["Victor Herbert's cello concerto", "Saint-Saëns' concerto", "Haydn's concerto", "Brahms' Double"], 0, "In New York."),
    q("The rewritten ending quotes…", ["A song Josefina loved", "A hymn", "The Czech anthem", "Yankee Doodle"], 0, "His own song."),
  ], { composers: ["dvorak"], stories: ["dvorak-josefina"] }),

  L(21, "romantic", "Rimsky-Korsakov: Scheherazade", "A symphonic suite (1888) on the Thousand and One Nights: a solo violin is Scheherazade, the heavy brass the Sultan. Rimsky later removed his movement titles — let the music tell it.", ["rimsky-scheherazade"], [
    ["The solo violin represents…", "Scheherazade, telling her tales."],
    ["The heavy unison opening?", "The Sultan Shahryar."],
    ["The four (withdrawn) titles?", "The Sea and Sinbad's Ship · The Kalendar Prince · The Young Prince and Princess · Festival at Baghdad, Shipwreck."],
    ["Why remove the titles?", "He wanted listeners to hear it as music, not a literal story."],
  ], [
    q("The solo violin represents…", ["Scheherazade", "Sinbad", "The Sultan", "The sea"], 0, "Her voice."),
    q("Rimsky later…", ["Removed the movement titles", "Added a chorus", "Made it a ballet", "Cut a movement"], 0, "Fewer pictures, more music."),
    q("It dates from…", ["1888", "1874", "1905", "1850"], 0, "Same year as the Russian Easter Overture."),
  ], { terms: ["program-music"], composers: ["rimsky"] }),

  L(22, "modern", "Richard Strauss: Thus Spoke Zarathustra", "A tone poem (1896) after Nietzsche's book. The famous sunrise — C, G, C over an organ pedal — then a journey of ideas ending in two keys at once.", ["strauss-zarathustra"], [
    ["Based on…", "Nietzsche's book Also sprach Zarathustra."],
    ["The opening?", "A sunrise: trumpet C–G–C over a deep organ pedal."],
    ["How does it end?", "Unresolved — B major above, C in the basses."],
    ["Its fame?", "Kubrick's 2001: A Space Odyssey (1968)."],
  ], [
    q("It's based on a book by…", ["Nietzsche", "Goethe", "Schopenhauer", "Hegel"], 0, "1883–85."),
    q("The opening depicts…", ["A sunrise", "A storm", "A funeral", "A dance"], 0, "Dawn."),
    q("It ends ambiguously between…", ["B and C", "A and E", "D and G", "F and B-flat"], 0, "Man vs nature, unresolved."),
  ], { terms: ["symphonic-poem"], composers: ["strauss"], stories: ["zarathustra-2001"] }),

  L(23, "modern", "Mahler: Symphony No. 5", "1901–02: from a trumpet's funeral call to a joyful finale. The fourth movement, the Adagietto for strings and harp, is said to be a love letter to Alma.", ["mahler-5"], [
    ["How does it open?", "A solo trumpet funeral fanfare."],
    ["The Adagietto is scored for…", "Strings and harp only."],
    ["The Adagietto's story?", "Said to be a love letter to Alma Schindler, whom Mahler married in 1902."],
    ["What made the Adagietto famous?", "Visconti's film Death in Venice (1971)."],
    ["Its key journey?", "C-sharp minor at the start, D major at the end."],
  ], [
    q("The Fifth opens with…", ["A solo trumpet", "A horn call", "Timpani", "The Adagietto"], 0, "A funeral summons."),
    q("The Adagietto is scored for…", ["Strings and harp", "Full orchestra", "Winds", "Solo piano"], 0, "Intimate."),
    q("Which film made it famous?", ["Death in Venice", "2001", "Apocalypse Now", "Amadeus"], 0, "1971."),
  ], { composers: ["mahler"] }),

  L(24, "modern", "Rachmaninoff: Symphony No. 2", "The sound of a comeback (1906–07). After his First Symphony's disaster, Rachmaninoff returned with this lush E-minor symphony — its slow movement built around a long clarinet solo.", ["rach-2"], [
    ["Why is it a comeback?", "His First Symphony's 1897 premiere was a disaster that sent him into depression."],
    ["Where did he write it?", "Dresden, 1906–07."],
    ["The slow movement's famous solo?", "A long clarinet melody."],
    ["Its premiere?", "St Petersburg, 1908, conducted by Rachmaninoff."],
  ], [
    q("The Adagio's famous long solo belongs to…", ["Clarinet", "Oboe", "Horn", "Cello"], 0, "One endless phrase."),
    q("He wrote it in…", ["Dresden", "Moscow", "New York", "Paris"], 0, "Away from distractions."),
    q("Its success followed the failure of…", ["His First Symphony", "Piano Concerto 3", "His opera", "The Vespers"], 0, "1897."),
  ], { composers: ["rachmaninoff"], stories: ["rach-collapse"] }),

  L(25, "modern", "Debussy: La Mer", "Three 'symphonic sketches' of the sea (1903–05): dawn to noon, the play of the waves, the dialogue of wind and sea. Hokusai's Great Wave was on the first edition's cover.", ["debussy-lamer"], [
    ["La mer's three sketches?", "From Dawn to Noon on the Sea · Play of the Waves · Dialogue of the Wind and the Sea."],
    ["The first edition's cover?", "Hokusai's The Great Wave off Kanagawa."],
    ["The 1905 premiere?", "Coolly received."],
    ["Debussy's sea?", "Largely from memory and imagination — much of it written inland."],
  ], [
    q("The first edition's cover showed…", ["Hokusai's Great Wave", "A Monet", "A photograph", "A ship"], 0, "Japanese art in Paris."),
    q("How many sketches?", ["3", "5", "4", "2"], 0, "A symphony in disguise."),
    q("The last sketch is titled…", ["Dialogue of the Wind and the Sea", "Shipwreck", "Calm Sea", "Night"], 0, "The storm."),
  ], { composers: ["debussy"] }),

  L(26, "modern", "Stravinsky: The Rite of Spring", "'Pictures from Pagan Russia' in two parts — The Adoration of the Earth and The Sacrifice — ending as a chosen maiden dances herself to death. Rhythm becomes the engine of music.", ["stravinsky-rite"], [
    ["The Rite's subtitle?", "Pictures from Pagan Russia."],
    ["Its two parts?", "The Adoration of the Earth · The Sacrifice."],
    ["How does it end?", "A chosen maiden dances herself to death."],
    ["Who designed it and shaped the scenario?", "Nicholas Roerich."],
    ["Who conducted the premiere?", "Pierre Monteux."],
  ], [
    q("The Rite ends with…", ["A maiden dancing herself to death", "A wedding", "Sunrise", "A procession"], 0, "The sacrifice."),
    q("The premiere's conductor?", ["Pierre Monteux", "Stravinsky", "Diaghilev", "Ravel"], 0, "Paris, 1913."),
    q("Designs and scenario came from…", ["Nicholas Roerich", "Picasso", "Matisse", "Bakst"], 0, "A specialist in ancient Russia."),
  ], { terms: ["ostinato", "additive"], composers: ["stravinsky"], stories: ["rite-riot"] }),

  L(27, "romantic", "Saint-Saëns: Symphony No. 3", "The 'Organ' Symphony (1886), commissioned by London's Philharmonic Society and dedicated to the memory of Liszt. Two parts, organ and four-hand piano, and a blazing C-major finale.", ["saintsaens-3"], [
    ["Commissioned by…", "The Philharmonic Society of London, 1886."],
    ["Dedicated to…", "The memory of Liszt, who died that year."],
    ["Extra keyboards?", "Organ and piano four-hands."],
    ["Its structure?", "Two big parts, each joining two movements."],
  ], [
    q("Dedicated to the memory of…", ["Liszt", "Berlioz", "Wagner", "Gounod"], 0, "His champion."),
    q("Commissioned by…", ["London's Philharmonic Society", "The Paris Opéra", "Napoleon III", "Notre-Dame"], 0, "1886."),
    q("Besides organ, which keyboard joins?", ["Piano four-hands", "Harpsichord", "Celesta", "Harmonium"], 0, "Sparkle in the finale."),
  ], { composers: ["saint-saens", "liszt"] }),

  L(28, "modern", "Holst: The Planets", "Seven movements (1914–16), one per planet's astrological character — Mars' 5/4 war machine to Neptune's offstage voices fading into silence. No Earth, no Pluto.", ["holst-planets"], [
    ["The seven planets?", "Mars, Venus, Mercury, Jupiter, Saturn, Uranus, Neptune."],
    ["Mars' meter?", "5/4 — a relentless war machine."],
    ["Jupiter's big tune became…", "The hymn 'I Vow to Thee, My Country'."],
    ["How does Neptune end?", "A wordless offstage women's choir fading away."],
  ], [
    q("Mars is in…", ["5/4", "3/4", "4/4", "6/8"], 0, "Uneven and menacing."),
    q("Jupiter's tune became…", ["'I Vow to Thee, My Country'", "'Jerusalem'", "'Rule, Britannia!'", "'God Save the King'"], 0, "A hymn."),
    q("Neptune ends with…", ["An offstage women's choir fading out", "A crash", "Organ solo", "A fanfare"], 0, "Into silence."),
  ], { composers: ["holst"], stories: ["holst-pluto"] }),

  L(29, "modern", "Copland: Appalachian Spring", "A ballet for Martha Graham (1944), first for just 13 instruments, now best known as a suite. Variations on the Shaker song 'Simple Gifts'. Pulitzer Prize, 1945.", ["copland-appalachian"], [
    ["Written for…", "Martha Graham's dance company."],
    ["Original scoring?", "13 instruments."],
    ["The famous variations are on…", "The Shaker song 'Simple Gifts'."],
    ["Its prize?", "The 1945 Pulitzer Prize for Music."],
  ], [
    q("It was originally scored for…", ["13 instruments", "Full orchestra", "Piano", "Strings only"], 0, "A chamber ballet."),
    q("The variations are on…", ["'Simple Gifts'", "'Shenandoah'", "'Amazing Grace'", "'Yankee Doodle'"], 0, "A Shaker song."),
    q("It won…", ["The Pulitzer Prize", "An Oscar", "A Grammy", "The Nobel"], 0, "1945."),
  ], { terms: ["variations"], composers: ["copland"], stories: ["appalachian"] }),

  L(30, "modern", "Shostakovich: Symphony No. 5", "After Pravda's 1936 attack, Shostakovich's career — maybe his life — rode on this symphony. Premiered in Leningrad in 1937 under Mravinsky to an enormous ovation. Is the finale's triumph sincere or forced?", ["shost-5"], [
    ["The 1936 attack?", "Pravda's 'Muddle Instead of Music', against his opera Lady Macbeth."],
    ["The premiere?", "Leningrad, November 1937, Yevgeny Mravinsky."],
    ["The audience reaction?", "An ovation said to have lasted about half an hour."],
    ["The finale debate?", "Genuine triumph or forced rejoicing?"],
  ], [
    q("Who conducted the premiere?", ["Mravinsky", "Stokowski", "Toscanini", "Koussevitzky"], 0, "Leningrad Philharmonic."),
    q("The 1936 attack appeared in…", ["Pravda", "Izvestia", "The Times", "Sovetskaya Muzyka"], 0, "Unsigned — probably from the top."),
    q("The finale's triumph is debated as…", ["Genuine or forced", "Comic or tragic", "Russian or German", "Early or late"], 0, "Irony under Stalin."),
  ], { composers: ["shostakovich"], stories: ["shost-pravda"] }),

  L(31, "modern", "Shostakovich: Symphony No. 10", "Written in 1953, the year Stalin died. A brutal scherzo, and Shostakovich's musical signature — D–E♭–C–B, 'DSCH' — set against a horn call encoding the name of a pupil he was drawn to.", ["shost-10"], [
    ["When was it written?", "1953 — the year of Stalin's death."],
    ["The DSCH motif?", "D–E♭–C–B: his initials in German note names (D. SCHostakovich)."],
    ["The horn call in movement 3?", "Encodes Elmira Nazirova, a former pupil."],
    ["The scherzo?", "Short and brutal — later claimed (from a disputed memoir) as a portrait of Stalin."],
  ], [
    q("The DSCH motif's notes?", ["D–E♭–C–B", "D–E–C–A", "C–D–E–F", "B–A–C–H"], 0, "German: Es = E♭, H = B."),
    q("It was written in the year of…", ["Stalin's death", "WWII's end", "The Revolution", "His death"], 0, "1953."),
    q("The 3rd-movement horn call encodes…", ["Elmira Nazirova's name", "Stalin's name", "Lenin's name", "His wife's name"], 0, "A musical cipher."),
  ], { terms: ["motive"], composers: ["shostakovich"] }),

  L(32, "modern", "The Ones That Got Away", "Great works that didn't make the thirty. Here's a starter list of my own (not Greenberg's), each worth a passport stamp: Beethoven 7, Brahms 1, Tchaikovsky 6, Dvořák 9, Sibelius 5, Ravel's Boléro.", ["beethoven-7", "brahms-1", "tchaik-6", "dvorak-9", "sibelius-5", "ravel-bolero"], [
    ["Beethoven 7 was called…", "'The apotheosis of the dance' — by Wagner."],
    ["Brahms 1's nickname?", "'Beethoven's Tenth' — Hans von Bülow."],
    ["Tchaikovsky 6, 'Pathétique'?", "Premiered nine days before he died (1893); ends slow and fading."],
    ["Dvořák 9, 'From the New World'?", "Premiered at Carnegie Hall, 1893."],
    ["Sibelius 5's finale theme?", "Inspired by sixteen swans he saw take flight."],
    ["Ravel's Boléro?", "One long crescendo on one tune and one rhythm."],
  ], [
    q("Who called Beethoven 7 'the apotheosis of the dance'?", ["Wagner", "Liszt", "Berlioz", "Brahms"], 0, "In 1849."),
    q("Tchaikovsky died how long after the Pathétique's premiere?", ["Nine days", "A year", "A month", "Five years"], 0, "1893."),
    q("Dvořák's New World premiered at…", ["Carnegie Hall", "The Met", "Prague", "London"], 0, "1893."),
  ], { composers: ["beethoven", "brahms", "tchaikovsky", "dvorak", "ravel"] }),
];

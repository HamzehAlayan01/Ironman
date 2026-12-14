// The 23 Greatest Solo Piano Works — 24 lectures. From general knowledge of the works; lecture 24's list is mine.
import type { EraId, Lecture, Q } from "./types.ts";

const q = (q: string, o: string[], a: number, why: string): Q => ({ q, o, a, why });
const L = (n: number, era: EraId, title: string, gist: string, listen: string[], cards: [string, string][], quiz: Q[], x: Partial<Lecture> = {}): Lecture => ({
  id: `piano-${String(n).padStart(2, "0")}`, course: "piano", n, title, era, gist, listen, cards, quiz, ...x,
});

export const PIANO: Lecture[] = [
  L(1, "baroque", "Piano Starts Here!", "The harpsichord plucks and can't shade loud and soft. Around 1700 Cristofori built a hammered keyboard that could — the 'pianoforte' — and the instrument grew into the modern iron-framed, 88-key piano.", ["bach-wtc"], [
    ["'Pianoforte' means…", "'Soft-loud' — it can play both, depending on touch."],
    ["Who invented it?", "Bartolomeo Cristofori, Florence, around 1700."],
    ["The harpsichord's limit?", "Its strings are plucked, so touch barely changes volume."],
    ["What made the modern piano?", "Iron frames, heavier strings and actions over the 19th century."],
    ["Standard number of keys?", "88."],
  ], [
    q("'Pianoforte' means…", ["Soft-loud", "Grand", "Keyboard", "Hammer"], 0, "Dynamics by touch."),
    q("A harpsichord's strings are…", ["Plucked", "Struck", "Bowed", "Blown"], 0, "By quills."),
    q("A modern piano has…", ["88 keys", "61 keys", "76 keys", "100 keys"], 0, "Seven-plus octaves."),
  ]),

  L(2, "baroque", "J. S. Bach: The Well-Tempered Clavier, Book One", "1722: a prelude and fugue in every major and minor key, climbing chromatically from C — proof that a well-tempered keyboard can play in all 24. The C-major prelude later carried Gounod's Ave Maria.", ["bach-wtc", "bach-cminor-fugue"], [
    ["Book One's date?", "1722 (Book Two about 1742)."],
    ["Its key order?", "Chromatic: C major, C minor, C♯ major, C♯ minor… up to B minor."],
    ["Gounod's Ave Maria?", "A melody laid over Bach's C-major prelude."],
    ["Hans von Bülow's nickname?", "The 'Old Testament' of the piano (Beethoven's sonatas, the New)."],
  ], [
    q("Gounod's Ave Maria sits over…", ["The C-major prelude", "The Goldberg aria", "A cello suite", "The Chaconne"], 0, "Prelude No. 1."),
    q("Von Bülow called the WTC…", ["The Old Testament", "The Bible", "The Gospel", "The Law"], 0, "Beethoven's sonatas = New Testament."),
    q("Book One was completed in…", ["1722", "1742", "1700", "1750"], 0, "Köthen years."),
  ], { terms: ["fugue", "prelude", "equal-temperament"], composers: ["bach"] }),

  L(3, "baroque", "J. S. Bach: Goldberg Variations", "1741: an aria, thirty variations and the aria again. Every third variation is a canon at a widening interval; the thirtieth is a quodlibet of folk songs. Glenn Gould made it famous twice.", ["bach-goldberg"], [
    ["Its structure?", "Aria, 30 variations, aria again."],
    ["Every third variation is…", "A canon — at the unison, then the second, third… up to the ninth."],
    ["Variation 30?", "A quodlibet — popular songs combined."],
    ["The insomnia story?", "That it was played for an insomniac count by his harpsichordist Goldberg — probably a legend."],
    ["The famous recordings?", "Glenn Gould, 1955 and 1981."],
  ], [
    q("How many variations?", ["30", "33", "12", "24"], 0, "Framed by the aria."),
    q("Every third variation is…", ["A canon", "A fugue", "A dance", "A chorale"], 0, "At growing intervals."),
    q("Variation 30 is a…", ["Quodlibet", "Fugue", "Passacaglia", "Toccata"], 0, "Folk songs combined."),
  ], { terms: ["variations", "imitation"], composers: ["bach"] }),

  L(4, "classical", "Mozart: Piano Sonata in C Minor, K. 457", "1784: Mozart at his most stormy, later published with the Fantasia K. 475 and dedicated to his pupil Therese von Trattner. Its fire points straight at Beethoven's Pathétique.", ["mozart-k457"], [
    ["Published with…", "The Fantasia in C minor, K. 475."],
    ["Dedicated to…", "His pupil Therese von Trattner."],
    ["C minor for Mozart?", "His storm key — also the key of Piano Concerto 24."],
    ["Its influence?", "Echoes in Beethoven's 'Pathétique' Sonata."],
  ], [
    q("It was published with…", ["Fantasia K. 475", "A rondo", "The Turkish March", "Variations"], 0, "A dark pair."),
    q("Dedicated to his pupil…", ["Therese von Trattner", "Constanze", "Aloysia Weber", "Nannerl"], 0, "1785."),
    q("Its stormy style anticipates Beethoven's…", ["Pathétique", "Moonlight", "Waldstein", "Hammerklavier"], 0, "Same key."),
  ], { composers: ["mozart"] }),

  L(5, "classical", "Beethoven: The Appassionata Sonata", "Op. 57 in F minor (1804–06), heroic-period fury at the keyboard. The nickname is a publisher's. A calm set of variations leads without a break into a ferocious finale.", ["beethoven-appass"], [
    ["Who named it 'Appassionata'?", "A publisher, after Beethoven's death."],
    ["Its key?", "F minor."],
    ["The middle movement?", "Hymn-like variations in D-flat major."],
    ["The link to the finale?", "No break — a crashing chord launches it."],
  ], [
    q("The nickname came from…", ["A later publisher", "Beethoven", "Czerny", "Napoleon"], 0, "1838."),
    q("The middle movement is…", ["Variations", "A rondo", "A fugue", "A scherzo"], 0, "Calm before the storm."),
    q("Its key?", ["F minor", "C minor", "D minor", "E-flat major"], 0, "Op. 57."),
  ], { terms: ["variations"], composers: ["beethoven"] }),

  L(6, "classical", "Beethoven: Diabelli Variations, Op. 120", "A publisher's little waltz became Beethoven's last great piano work (1819–23): 33 variations, from parody to the sublime, with a sly quote from Don Giovanni.", ["beethoven-diabelli"], [
    ["How many variations?", "33."],
    ["Diabelli's plan?", "One variation each from about fifty composers — including an eleven-year-old Liszt."],
    ["Variation 22 quotes…", "Leporello's 'Notte e giorno faticar' from Don Giovanni."],
    ["Written when?", "1819–23, alongside the Missa solemnis and Ninth."],
  ], [
    q("Variation 22 quotes…", ["Don Giovanni", "The Magic Flute", "Messiah", "His Fifth"], 0, "Leporello complaining."),
    q("Which child contributed to Diabelli's project?", ["Liszt", "Chopin", "Mendelssohn", "Clara Wieck"], 0, "Aged eleven."),
    q("How many variations did Beethoven write?", ["33", "50", "12", "30"], 0, "Instead of one."),
  ], { terms: ["variations"], composers: ["beethoven", "liszt"], stories: ["diabelli"] }),

  L(7, "romantic", "Schubert: Piano Sonata No. 21 in B-flat Major", "D. 960, September 1828 — the last of three final sonatas, written weeks before Schubert's death. A serene song of a theme, troubled by a distant low trill.", ["schubert-d960"], [
    ["When was it written?", "September 1828 — about two months before he died."],
    ["The first movement's mystery?", "A soft, ominous trill deep in the bass."],
    ["The slow movement's key?", "C-sharp minor."],
    ["Published?", "Posthumously, about ten years later."],
  ], [
    q("The opening's mysterious interruption?", ["A low bass trill", "A fanfare", "A silence", "A chord cluster"], 0, "Like distant thunder."),
    q("It was written in…", ["1828", "1822", "1815", "1830"], 0, "His last year."),
    q("The slow movement is in…", ["C-sharp minor", "B-flat major", "E-flat major", "F minor"], 0, "A remote key."),
  ], { composers: ["schubert"], stories: ["schubert-torch"] }),

  L(8, "romantic", "Chopin: Preludes, Op. 28", "Twenty-four miniatures in every key, finished on Majorca in the winter of 1838–39. Bach-inspired, but ordered round the circle of fifths — each major followed by its relative minor.", ["chopin-preludes"], [
    ["Their key order?", "Circle of fifths with relative minors: C, A minor, G, E minor…"],
    ["Where were they finished?", "Majorca, winter 1838–39, with George Sand."],
    ["The 'Raindrop' prelude?", "No. 15 in D-flat — its repeated note like dripping rain."],
    ["Which prelude was played at his funeral?", "No. 4 in E minor."],
  ], [
    q("Their order follows…", ["The circle of fifths", "Chromatic steps", "Alphabetical keys", "Random"], 0, "Unlike Bach's chromatic order."),
    q("The 'Raindrop' is No.…", ["15", "4", "20", "1"], 0, "D-flat major."),
    q("They were finished on…", ["Majorca", "Paris", "Warsaw", "Vienna"], 0, "A cold monastery."),
  ], { terms: ["prelude"], composers: ["chopin", "bach"], stories: ["chopin-heart"] }),

  L(9, "romantic", "Chopin: Ballade in G Minor, Op. 23", "Chopin invented the piano ballade: an instrumental story with no words. The first (1835) builds from a lonely opening to a whirlwind coda. Linked by Schumann to the poems of Mickiewicz.", ["chopin-ballade1"], [
    ["What did Chopin invent?", "The ballade as a piano genre."],
    ["Its meter?", "6/4 — a lilting narrative rhythm."],
    ["The poet linked to it?", "Adam Mickiewicz, according to Schumann."],
    ["Its role in film?", "Szpilman plays it in The Pianist (2002)."],
  ], [
    q("Chopin invented the piano…", ["Ballade", "Nocturne", "Sonata", "Étude"], 0, "John Field invented the nocturne."),
    q("Which film features it?", ["The Pianist", "Amadeus", "Shine", "Immortal Beloved"], 0, "2002."),
    q("The poet linked to the ballades?", ["Mickiewicz", "Pushkin", "Byron", "Heine"], 0, "Poland's national poet."),
  ], { composers: ["chopin"] }),

  L(10, "romantic", "Schumann: Kreisleriana", "Eight fantasies (1838) named for E.T.A. Hoffmann's mad conductor Kreisler, dedicated to Chopin, haunted by Clara. Schumann's two selves — fiery Florestan and dreamy Eusebius — trade places.", ["schumann-kreisleriana"], [
    ["Named after…", "Johannes Kreisler, a mad Kapellmeister invented by E.T.A. Hoffmann."],
    ["How many pieces?", "Eight."],
    ["Dedicated to…", "Chopin."],
    ["Florestan and Eusebius?", "Schumann's two inner characters: impulsive and dreamy."],
  ], [
    q("Kreisler is a character by…", ["E.T.A. Hoffmann", "Goethe", "Jean Paul", "Heine"], 0, "A wild musician."),
    q("Dedicated to…", ["Chopin", "Liszt", "Clara", "Mendelssohn"], 0, "Who didn't much care for it."),
    q("Florestan and Eusebius are…", ["Schumann's two personas", "His sons", "Two critics", "Opera characters"], 0, "Fire and dream."),
  ], { composers: ["schumann", "chopin"], stories: ["clara"] }),

  L(11, "romantic", "Liszt: Years of Pilgrimage", "Années de pèlerinage: Liszt's travel diary in three 'years' — Switzerland, Italy, and a late third. Petrarch sonnets, a Dante sonata, and the shimmering Fountains of the Villa d'Este that point to Impressionism.", ["liszt-annees"], [
    ["The three 'years'?", "Switzerland, Italy, and the Third Year."],
    ["The Dante Sonata?", "Après une lecture du Dante — in the Italy volume."],
    ["Les jeux d'eaux à la Villa d'Este?", "Late water music that foreshadows Ravel and Debussy."],
    ["Liszt's travel companion?", "Countess Marie d'Agoult."],
  ], [
    q("The Dante Sonata is in…", ["The Italy volume", "Switzerland", "The Third Year", "Venezia e Napoli"], 0, "Inspired by Dante."),
    q("The Villa d'Este fountains foreshadow…", ["Impressionism", "Serialism", "Minimalism", "Jazz"], 0, "Water in sound."),
    q("Liszt traveled with…", ["Marie d'Agoult", "George Sand", "Clara Schumann", "Princess Carolyne"], 0, "In the 1830s."),
  ], { composers: ["liszt"], stories: ["lisztomania"] }),

  L(12, "romantic", "Liszt: Sonata in B Minor", "One movement, about half an hour (1852–53), holding a whole four-movement sonata inside it — built by transforming a few themes. Dedicated to Schumann.", ["liszt-sonata"], [
    ["Its shape?", "A single movement containing a multi-movement sonata."],
    ["Its technique?", "Thematic transformation — a few themes changing character."],
    ["Dedicated to…", "Robert Schumann (returning Schumann's dedication of his Fantasy)."],
    ["How does it end?", "Quietly, deep in the bass."],
  ], [
    q("Dedicated to…", ["Schumann", "Wagner", "Chopin", "Berlioz"], 0, "A returned favor."),
    q("Its structure?", ["One movement holding a whole sonata", "Four separate movements", "Theme and variations", "A suite"], 0, "Double-function form."),
    q("Its key technique?", ["Thematic transformation", "Twelve-tone", "Fugue only", "Ground bass"], 0, "Liszt's method."),
  ], { composers: ["liszt", "schumann"] }),

  L(13, "romantic", "Brahms: Handel Variations, Op. 24", "1861: 25 variations and a fugue on an air from a Handel harpsichord suite, a birthday gift for Clara Schumann. Baroque order filled with Romantic invention.", ["brahms-handel"], [
    ["The theme's source?", "An air from a Handel harpsichord suite (in B-flat)."],
    ["Structure?", "25 variations and a fugue."],
    ["Written for…", "Clara Schumann's birthday, 1861."],
    ["Wagner's reaction?", "He reportedly said it showed what could still be done with old forms."],
  ], [
    q("How many variations?", ["25 + a fugue", "30", "33", "12"], 0, "Fugue as finale."),
    q("The theme comes from Handel's…", ["Harpsichord suite", "Messiah", "Water Music", "Organ concerto"], 0, "An air."),
    q("Written for…", ["Clara Schumann's birthday", "Joachim", "The Emperor", "Liszt"], 0, "September 1861."),
  ], { terms: ["variations", "fugue"], composers: ["brahms", "handel"] }),

  L(14, "romantic", "Brahms: Six Pieces for Piano, Op. 118", "Late Brahms (1893): six intimate pieces for Clara — intermezzi, a ballade, a romance. The A-major Intermezzo, No. 2, is one of the most loved piano pieces ever written.", ["brahms-118"], [
    ["How many pieces?", "Six."],
    ["Dedicated to…", "Clara Schumann."],
    ["The most famous?", "No. 2, Intermezzo in A major."],
    ["The mood of late Brahms?", "Inward, autumnal, tender."],
  ], [
    q("Op. 118 contains…", ["6 pieces", "24 pieces", "3 pieces", "12 pieces"], 0, "Intermezzi and more."),
    q("Dedicated to…", ["Clara Schumann", "Joachim", "Dvořák", "Elisabeth von Herzogenberg"], 0, "Late in both their lives."),
    q("The best-loved of the set?", ["Intermezzo in A major", "Ballade in G minor", "Romance in F", "Intermezzo in E-flat minor"], 0, "No. 2."),
  ], { composers: ["brahms"] }),

  L(15, "romantic", "Mussorgsky: Pictures at an Exhibition", "A walk through his late friend Hartmann's drawings (1874): gnome, old castle, ox cart, unhatched chicks, Baba Yaga's hut and the Great Gate of Kiev, linked by a Promenade. Ravel's 1922 orchestration made it world famous.", ["mussorgsky-pictures"], [
    ["The Promenade?", "Mussorgsky himself walking between the pictures."],
    ["How does it end?", "The Great Gate of Kiev."],
    ["Bydło?", "A lumbering Polish ox cart."],
    ["Who orchestrated it famously?", "Ravel, 1922, for the conductor Koussevitzky."],
  ], [
    q("Pictures ends with…", ["The Great Gate of Kiev", "Baba Yaga", "The Old Castle", "The Catacombs"], 0, "Bells and grandeur."),
    q("Ravel's orchestration was commissioned by…", ["Koussevitzky", "Diaghilev", "Stokowski", "Toscanini"], 0, "1922."),
    q("Bydło depicts…", ["An ox cart", "A castle", "A market", "A witch"], 0, "Heavy and slow."),
  ], { terms: ["additive"], composers: ["mussorgsky", "ravel"], stories: ["hartmann"] }),

  L(16, "modern", "Debussy: 'The Sunken Cathedral'", "La cathédrale engloutie (Préludes Book 1, No. 10): the Breton legend of Ys, a cathedral rising from the sea at dawn, bells tolling, then sinking back. Chords glide in parallel; the title comes at the end.", ["debussy-cathedrale"], [
    ["The legend?", "The drowned city of Ys in Brittany — its cathedral rises at dawn."],
    ["Planing?", "Chords sliding in parallel, the same shape moving up and down."],
    ["Where does Debussy put the titles?", "At the end of each prelude, in brackets — hear first, name later."],
    ["Its sound?", "Bells, organ-like chords, the sustain pedal blurring layers."],
  ], [
    q("The legend comes from…", ["Brittany", "Venice", "Normandy", "Cornwall"], 0, "The city of Ys."),
    q("Debussy places the titles…", ["At the end", "At the start", "In the middle", "Nowhere"], 0, "After the music."),
    q("Chords moving in parallel are called…", ["Planing", "Counterpoint", "Inversion", "Modulation"], 0, "A Debussy fingerprint."),
  ], { composers: ["debussy"] }),

  L(17, "modern", "Debussy: Preludes, Book One", "Twelve preludes (1909–10): sails or veils on a whole-tone scale, a girl with flaxen hair in pentatonic calm, footsteps in the snow, music-hall minstrels.", ["debussy-preludes1"], [
    ["How many preludes in Book One?", "Twelve (Book Two, 1913, has twelve more)."],
    ["Voiles?", "'Sails' or 'veils' — almost entirely whole-tone."],
    ["La fille aux cheveux de lin?", "'The Girl with the Flaxen Hair' — a gentle pentatonic melody."],
    ["Des pas sur la neige?", "'Footsteps in the Snow' — a frozen, desolate ostinato."],
  ], [
    q("Voiles is mostly built on…", ["The whole-tone scale", "The major scale", "A twelve-tone row", "A blues scale"], 0, "Blurred and floating."),
    q("How many preludes in Book One?", ["12", "24", "10", "6"], 0, "Two books of twelve."),
    q("'La fille aux cheveux de lin' means…", ["The girl with the flaxen hair", "The sunken girl", "The dancing girl", "The girl in the snow"], 0, "After Leconte de Lisle."),
  ], { terms: ["whole-tone", "pentatonic", "prelude"], composers: ["debussy"] }),

  L(18, "modern", "Albéniz: Iberia", "Twelve impressions of Spain, mostly Andalusia, in four books (1905–08) — written in France, and among the hardest piano music ever. Debussy was dazzled.", ["albeniz-iberia"], [
    ["Iberia's size?", "Twelve pieces in four books."],
    ["Mostly evoking…", "Andalusia — Seville, Málaga, the Albaicín of Granada."],
    ["Its reputation?", "Fiendishly difficult."],
    ["Written where?", "In France, in exile from Spain."],
  ], [
    q("Iberia has…", ["12 pieces", "4 pieces", "24 pieces", "6 pieces"], 0, "Four books of three."),
    q("It mostly evokes…", ["Andalusia", "Catalonia", "Galicia", "Castile"], 0, "The south."),
    q("It's famous for…", ["Extreme difficulty", "Simplicity", "Being for four hands", "Being unfinished"], 0, "Thick textures."),
  ], { terms: ["nationalism"], composers: ["albeniz"] }),

  L(19, "modern", "Ravel: Valses nobles et sentimentales", "Eight waltzes (1911) borrowing Schubert's titles, premiered anonymously at a concert where the audience had to guess the composers — many guessed wrong. Later a ballet.", ["ravel-valses"], [
    ["Whose titles did Ravel borrow?", "Schubert's (Valses nobles; Valses sentimentales)."],
    ["How many waltzes?", "Eight (seven and an epilogue)."],
    ["Its odd premiere?", "Anonymous — listeners voted on who wrote each piece."],
    ["Its later life?", "Orchestrated as the ballet Adélaïde (1912)."],
  ], [
    q("The title is borrowed from…", ["Schubert", "Johann Strauss", "Chopin", "Brahms"], 0, "Homage."),
    q("It was premiered…", ["Anonymously", "At the Opéra", "By Ravel conducting", "On the radio"], 0, "A guessing game."),
    q("How many waltzes?", ["8", "12", "6", "24"], 0, "Including the epilogue."),
  ], { composers: ["ravel", "schubert"] }),

  L(20, "modern", "Scriabin: Piano Sonata No. 5", "One ecstatic movement (1907), written in days after his orchestral Poem of Ecstasy. Scriabin began as a Chopin disciple and ended in a mystical harmonic world of his own.", ["scriabin-5"], [
    ["Its structure?", "A single movement."],
    ["Its orchestral twin?", "The Poem of Ecstasy, finished just before."],
    ["Scriabin's early idol?", "Chopin."],
    ["Its ending?", "A flight upward — ecstasy, not resolution."],
  ], [
    q("Its structure?", ["One movement", "Four movements", "Variations", "A suite"], 0, "Continuous."),
    q("Its companion orchestral work?", ["Poem of Ecstasy", "Prometheus", "Symphony 1", "Rêverie"], 0, "Same period, same ideas."),
    q("Scriabin's early idol?", ["Chopin", "Bach", "Wagner", "Debussy"], 0, "Preludes and études."),
  ], { composers: ["scriabin", "chopin"] }),

  L(21, "modern", "Rachmaninoff: Études-tableaux", "'Study-pictures' (Op. 33, 1911; Op. 39, 1916–17): virtuoso studies with secret images. Rachmaninoff only hinted at some when Respighi orchestrated five — Little Red Riding Hood and the Wolf among them.", ["rach-etudes"], [
    ["Études-tableaux means…", "'Study-pictures' — technique plus an image."],
    ["The two sets?", "Op. 33 (1911) and Op. 39 (1916–17)."],
    ["Who orchestrated five of them?", "Ottorino Respighi (1930)."],
    ["Op. 39 No. 6 depicts…", "Little Red Riding Hood and the Wolf."],
  ], [
    q("Who orchestrated five Études-tableaux?", ["Respighi", "Ravel", "Stokowski", "Prokofiev"], 0, "With hints from Rachmaninoff."),
    q("Op. 39 No. 6 depicts…", ["Red Riding Hood and the Wolf", "The sea and gulls", "A funeral", "A fair"], 0, "Chase music."),
    q("Rachmaninoff preferred to…", ["Keep the pictures secret", "Publish long programs", "Title each one", "Explain in letters"], 0, "Let listeners imagine."),
  ], { terms: ["etude"], composers: ["rachmaninoff"] }),

  L(22, "modern", "Prokofiev: Piano Sonata No. 7", "One of the three 'War Sonatas' (1939–42), premiered by Sviatoslav Richter in 1943 after learning it in days. A steel-and-motor finale in 7/8.", ["prokofiev-7"], [
    ["The War Sonatas?", "Nos. 6, 7 and 8."],
    ["Who premiered No. 7?", "Sviatoslav Richter, 1943 — learned in about four days."],
    ["The finale's meter?", "7/8 — Precipitato, relentless."],
    ["Its award?", "A Stalin Prize."],
  ], [
    q("The finale's meter?", ["7/8", "3/4", "5/4", "6/8"], 0, "Lopsided and driving."),
    q("Who premiered it?", ["Richter", "Gilels", "Horowitz", "Prokofiev"], 0, "Moscow, 1943."),
    q("It belongs to…", ["The War Sonatas", "The Russian Five", "The Soviet cycle", "Romeo and Juliet"], 0, "Nos. 6–8."),
  ], { terms: ["additive"], composers: ["prokofiev"] }),

  L(23, "modern", "Copland: Piano Variations", "1930: austere, dissonant, hammered — the opposite of Appalachian Spring. Twenty variations grown from a four-note cell.", ["copland-pvar"], [
    ["Composed in…", "1930."],
    ["Built from…", "A stark four-note motive."],
    ["How many variations?", "Twenty, plus a coda."],
    ["Its style?", "Hard, angular, modernist."],
  ], [
    q("It's built from…", ["A four-note motive", "A folk song", "A twelve-tone row", "A hymn"], 0, "A tiny cell."),
    q("Composed in…", ["1930", "1944", "1957", "1920"], 0, "Early Copland."),
    q("Its style compared with Appalachian Spring?", ["Austere and dissonant", "Gentle and folk-like", "Jazzy", "Romantic"], 0, "Two Coplands."),
  ], { terms: ["variations", "motive"], composers: ["copland"] }),

  L(24, "modern", "The A-List", "The ones that didn't fit. My own starter list (not Greenberg's), each worth a passport stamp: Beethoven's Hammerklavier, Schumann's Fantasy in C, Chopin's Fourth Ballade, Ravel's Gaspard de la nuit.", ["beethoven-hammerklavier", "schumann-fantasie", "chopin-ballade4", "ravel-gaspard"], [
    ["The Hammerklavier?", "Beethoven's Op. 106 (1818) — his longest, hardest sonata, ending with a huge fugue."],
    ["Schumann's Fantasy in C quotes…", "Beethoven's song cycle An die ferne Geliebte — a message to Clara."],
    ["Chopin's Fourth Ballade?", "In F minor (1842) — often called his greatest piece."],
    ["Ravel's Gaspard de la nuit?", "Three poems; 'Scarbo' was meant to out-do Balakirev's Islamey in difficulty."],
  ], [
    q("The Hammerklavier ends with…", ["A huge fugue", "A waltz", "A slow coda", "Variations"], 0, "Op. 106."),
    q("Schumann's Fantasy quotes…", ["Beethoven's An die ferne Geliebte", "Bach", "Chopin", "A folk song"], 0, "'To the distant beloved'."),
    q("'Scarbo' was meant to out-do…", ["Balakirev's Islamey", "Liszt's Sonata", "Chopin's études", "Ravel's Boléro"], 0, "In difficulty."),
  ], { composers: ["beethoven", "schumann", "chopin", "ravel"] }),
];

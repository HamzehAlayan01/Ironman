// Understanding the Fundamentals of Music — 16 lectures. Built from the course guidebook's outlines; my own words.
import type { Lecture, Q } from "./types.ts";

const q = (q: string, o: string[], a: number, why: string): Q => ({ q, o, a, why });
const L = (n: number, title: string, gist: string, listen: string[], cards: [string, string][], quiz: Q[], x: Partial<Lecture> = {}): Lecture => ({
  id: `fund-${String(n).padStart(2, "0")}`, course: "fund", n, title, era: "basics", gist, listen, cards, quiz, ...x,
});

export const FUND: Lecture[] = [
  L(1, "The Language of Music", "Music is a language learned by ear, not a science of rules. 'Sound in time.' Instruments fall into five families by how they make sound; the bowed strings are the orchestra's core.", ["bach-partita2", "tchaik-4", "beethoven-131"], [
    ["Greenberg's working definition of music?", "Sound in time — time ordered by sound."],
    ["The five instrument families?", "Strings, woodwinds, brass, percussion, keyboards — sorted by how the sound starts and is kept going."],
    ["Why are keyboards an awkward family?", "The harpsichord is really a plucked string, the piano a struck (percussion) one, the organ a wind instrument."],
    ["The violin family's four members?", "Violin, viola, cello, double bass."],
    ["Pizzicato?", "Plucking the strings instead of bowing."],
    ["Tchaikovsky's Fourth, third movement — the string trick?", "The strings play the whole scherzo pizzicato."],
  ], [
    q("Strictly, which instrument is percussion?", ["Harpsichord", "Piano", "Organ", "Harp"], 1, "Hammers strike the strings: the piano is a percussion instrument with strings."),
    q("'Music theory' is best thought of as…", ["A science of fixed rules", "A language learned by ear", "Pure mathematics", "Reading notation"], 1, "The course treats musical syntax like a language: first hear, then understand."),
    q("The most numerous instruments in a modern orchestra?", ["Brass", "Bowed strings", "Woodwinds", "Percussion"], 1, "The bowed strings are the orchestra's backbone."),
  ], { terms: ["timbre"], composers: ["bach", "tchaikovsky"] }),

  L(2, "Timbre, Continued", "Plucked strings and the winds. Winds come in families (soprano to bass); double reeds, single reeds and the reedless flute each have their own color. Transposing instruments and dynamics.", ["stravinsky-rite", "berlioz-fantastique", "sousa-stars"], [
    ["The double-reed instruments?", "Oboe, English horn, bassoon, contrabassoon."],
    ["The single-reed instruments?", "Clarinets and saxophones."],
    ["How does a flute make sound?", "Air blown across an opening — no reed at all."],
    ["The wind quintet?", "Flute, oboe, clarinet, bassoon — and a horn, which is brass."],
    ["What opens The Rite of Spring?", "A solo bassoon, strained at the very top of its range."],
    ["Fixed vs graded dynamics?", "Fixed levels (piano, forte) vs gradual change (crescendo, diminuendo)."],
  ], [
    q("Which is a double-reed instrument?", ["Clarinet", "Saxophone", "Oboe", "Flute"], 2, "Oboe, English horn and bassoon use two reeds vibrating against each other."),
    q("Which wind quintet member isn't a woodwind?", ["Bassoon", "Horn", "Oboe", "Flute"], 1, "The French horn is brass; it joins because it blends so well."),
    q("The Rite of Spring begins with…", ["A bassoon in its highest register", "A tuba", "A solo violin", "Timpani"], 0, "Stravinsky makes a familiar instrument sound strange by pushing it out of its comfort zone."),
  ], { terms: ["transposing", "dynamics"], composers: ["stravinsky", "berlioz"] }),

  L(3, "Timbre, Part 3", "Brass and percussion, pitched and unpitched. The orchestra was born in the 17th-century opera house as a string band and kept adding colors; the 20th century added percussion by the truckload.", ["haydn-94", "beethoven-5", "brahms-4"], [
    ["The four main brass instruments?", "Horn, trumpet, trombone, tuba."],
    ["Why is the trumpet so bright?", "Its mostly cylindrical bore."],
    ["Pitched vs unpitched percussion?", "Pitched: timpani, xylophone, glockenspiel. Unpitched: snare, cymbals, bass drum, triangle."],
    ["Where was the orchestra born?", "In the 17th-century opera house."],
    ["What does Beethoven add for the Fifth's finale?", "Trombones (with piccolo and contrabassoon) — saved for the triumph."],
    ["Brahms Fourth, third movement — a rare color for him?", "A triangle."],
  ], [
    q("Which percussion instrument is pitched?", ["Snare drum", "Timpani", "Cymbals", "Bass drum"], 1, "Timpani are tuned to specific notes."),
    q("The orchestra grew out of…", ["The church choir", "The opera house", "Military bands", "Dance halls"], 1, "Opera needed instruments; the band became the orchestra."),
    q("Beethoven holds back which instruments until the Fifth's finale?", ["Trombones", "Harp", "Celesta", "Saxophone"], 0, "Their entrance makes the C-major triumph blaze."),
  ], { composers: ["haydn", "beethoven", "brahms"] }),

  L(4, "Beat and Tempo", "Now the time side of music. The beat is the pulse you move to; tempo is its speed, given in words or metronome numbers. A beat can be steady, flexible (rubato) or nearly invisible.", ["sousa-stars", "beethoven-3", "wagner-tristan"], [
    ["The beat?", "The shortest time division you can comfortably move your body to."],
    ["Tempo words, slow to fast?", "Largo, adagio, andante, moderato, allegro, presto."],
    ["Andante literally means?", "'Walking' — a walking pace."],
    ["A metronome marking like ♩ = 120?", "120 beats per minute."],
    ["Rubato?", "'Robbed' time: the pulse stretched and pulled for expression."],
    ["Tristan und Isolde's prelude — the beat?", "Almost imperceptible: time seems to float."],
  ], [
    q("Which tempo is fastest?", ["Andante", "Adagio", "Presto", "Largo"], 2, "Presto = very fast."),
    q("Which piece shows a beat you can barely feel?", ["Stars and Stripes Forever", "Tristan prelude", "Maple Leaf Rag", "Eine kleine Nachtmusik"], 1, "Wagner blurs the pulse on purpose."),
    q("'Andante' literally means…", ["Walking", "Very fast", "Broadly", "Lively"], 0, "From the Italian andare, to go/walk."),
  ], { terms: ["beat", "tempo"], composers: ["wagner"] }),

  L(5, "Meter, Part 1", "Meter is how beats group — in twos or threes — and you find it with your body. Triple meter is dance meter (minuet, waltz). Chant has no meter. Bar lines and time signatures came later to make notation readable.", ["mahler-1", "ave-maris", "haydn-94"], [
    ["Meter?", "How beats are grouped: in twos (duple) or threes (triple)."],
    ["How do you find the meter?", "Physically — tap or conduct and feel where the strong beat (downbeat) falls."],
    ["Triple meter's roots?", "Dance: the minuet, later the waltz."],
    ["Does plainchant have meter?", "No — it follows the rhythm of the words."],
    ["A 3/4 time signature means?", "Three beats per measure; the quarter note gets the beat."],
  ], [
    q("A waltz is in…", ["Duple meter", "Triple meter", "Quadruple meter", "No meter"], 1, "ONE-two-three."),
    q("Plainchant's meter?", ["Duple", "Triple", "None", "Compound"], 2, "Chant is unmetered."),
    q("In 3/4, the '3' tells you…", ["Beats per measure", "How many measures", "The tempo", "The key"], 0, "Top number = beats per measure."),
  ], { terms: ["meter", "downbeat"], composers: ["mahler", "haydn"] }),

  L(6, "Meter, Part 2", "Breaking the pattern: syncopation, hemiola, compound meter (beats split in three), additive meter (2s and 3s mixed) and asymmetry.", ["joplin-mapleleaf", "beethoven-3", "mussorgsky-pictures", "brubeck-bluerondo"], [
    ["Syncopation?", "An accent where you don't expect one — off the downbeat."],
    ["Hemiola?", "Accents that make triple measures sound like duple for a moment."],
    ["6/8 is…", "Compound duple: two beats, each split into three."],
    ["Additive meter?", "Groups of twos and threes added together (e.g. 2+2+2+3)."],
    ["Blue Rondo à la Turk's 9/8?", "Grouped 2+2+2+3."],
    ["Mussorgsky's Promenade?", "Switches between 5 and 6 beats — 'in Russian style'."],
  ], [
    q("6/8 is…", ["Simple triple", "Compound duple", "Additive", "Asymmetrical"], 1, "Two beats, each divided in three."),
    q("Ragtime's signature rhythmic trait?", ["Syncopation", "Hemiola", "No meter", "Rubato"], 0, "Accents against the steady left hand."),
    q("Blue Rondo à la Turk groups 9 beats as…", ["3+3+3", "2+2+2+3", "4+5", "9"], 1, "An additive meter borrowed from Turkish street music."),
  ], { terms: ["syncopation", "hemiola", "compound", "additive"], composers: ["mussorgsky", "beethoven"] }),

  L(7, "Pitch and Mode, Part 1", "Sound is a pressure wave. A pitch has one clear fundamental frequency you could sing; a note is a pitch written down with a length. Orchestras tune to A = 440. Western music uses 12 pitches.", ["bach-suite1"], [
    ["Pitch vs noise?", "A pitch has a single fundamental frequency you could sing; noise doesn't."],
    ["What gives a pitch its timbre?", "The overtones sounding above the fundamental."],
    ["Pitch vs note?", "A note is a pitch that's been notated — given a duration."],
    ["Concert A?", "440 vibrations per second."],
    ["How many pitches in the Western collection?", "Twelve."],
  ], [
    q("Concert A today is…", ["415 Hz", "432 Hz", "440 Hz", "466 Hz"], 2, "A440 is the modern standard."),
    q("A note differs from a pitch because it…", ["Is louder", "Has a written duration", "Has no overtones", "Is higher"], 1, "Notation adds duration."),
    q("How many different pitches does Western music use?", ["5", "7", "12", "24"], 2, "The chromatic collection: 12."),
  ], { terms: ["pitch"] }),

  L(8, "Pitch and Mode, Part 2", "The octave (2:1) is the basic interval. The West split it into seven pitches: the diatonic modes. Play the white keys from different notes and you get different modes; the third degree makes a mode bright or dark.", ["dies-irae", "beethoven-3"], [
    ["The octave's ratio?", "2:1."],
    ["A mode?", "A seven-note diatonic collection with its own pattern of whole and half steps."],
    ["Ionian and Aeolian are…", "Major and natural minor."],
    ["White keys from G to G?", "Mixolydian."],
    ["White keys from D to D?", "Dorian — the mode of the Dies irae chant."],
    ["What makes a mode bright or dark?", "Its third degree: major third bright, minor third dark."],
  ], [
    q("The major scale's old name?", ["Dorian", "Ionian", "Aeolian", "Lydian"], 1, "Ionian = major."),
    q("What decides a mode's brightness most?", ["The 3rd degree", "The 5th", "The 7th", "The octave"], 0, "Major vs minor third."),
    q("White keys G to G form…", ["Lydian", "Mixolydian", "Phrygian", "Locrian"], 1, "A major scale with a flattened seventh."),
  ], { terms: ["octave", "mode", "diatonic"] }),

  L(9, "Intervals and Tunings", "Pythagoras tied intervals to ratios. Around the tonic sit the dominant and subdominant. Tuning moved from Pythagorean through centuries of experiment to equal temperament (universal by the 1850s), giving 12 major and 12 minor keys.", ["bach-wtc"], [
    ["Ratio of a perfect fifth?", "3:2."],
    ["Ratio of a perfect fourth?", "4:3."],
    ["Dominant and subdominant?", "The 5th and 4th degrees — the tonic's strongest neighbors."],
    ["Why are Lydian and Locrian little used?", "A tritone sits where the perfect fourth or fifth should be."],
    ["When did equal temperament become universal?", "By about the 1850s."],
    ["How many major and minor keys?", "12 + 12 = 24."],
  ], [
    q("The ratio of a perfect fifth?", ["2:1", "3:2", "4:3", "5:4"], 1, "Pythagoras' second simplest ratio."),
    q("Equal temperament divides the octave into…", ["7 unequal steps", "12 equal semitones", "24 quarter-tones", "5 steps"], 1, "So every key works equally."),
    q("Which mode is almost useless in tonal music?", ["Ionian", "Aeolian", "Locrian", "Mixolydian"], 2, "Its fifth is diminished — no stable home."),
  ], { terms: ["tonic", "dominant", "subdominant", "equal-temperament"], stories: ["pythagoras"] }),

  L(10, "Tonality, Key Signature, and the Circle of Fifths", "Tonality = a pull toward one home pitch, set up by melody, harmony or sheer repetition. The circle of fifths arranges keys like a clock: neighbors are close, opposites (a tritone apart) are as far as it gets.", ["dies-irae", "stravinsky-petrushka"], [
    ["Tonality?", "The pull of a piece toward one home pitch and chord."],
    ["Three ways to set up a tonality?", "Melodic implication, harmonic resolution, or plain assertion (repetition)."],
    ["G major's key signature?", "One sharp (F♯). F major: one flat (B♭)."],
    ["Relative minor of C major?", "A minor — same key signature."],
    ["The most distant key from C?", "F♯/G♭ — six 'hours' away, a tritone."],
    ["The Petrushka chord?", "C major and F♯ major sounded together — two keys a tritone apart."],
  ], [
    q("G major's key signature?", ["1 flat", "1 sharp", "2 sharps", "None"], 1, "One step clockwise from C adds a sharp."),
    q("C major and A minor are…", ["Parallel keys", "Relative keys", "Distant keys", "Enharmonic"], 1, "They share a key signature."),
    q("The key farthest from C?", ["G", "F", "F♯", "A"], 2, "Opposite on the circle."),
  ], { terms: ["circle-of-fifths", "tritone"], composers: ["stravinsky"] }),

  L(11, "Intervals Revisited and Expanded", "An interval's name gives size and quality: major, minor, perfect, augmented, diminished. The whole-tone scale, the tritone, complementary intervals (they add up to an octave) and compound intervals.", ["debussy-preludes1", "strauss-zarathustra"], [
    ["What does an interval's name tell you?", "Its size (third, fifth) and quality (major, minor, perfect…)."],
    ["Minor third vs major third?", "3 semitones vs 4."],
    ["Perfect fifth?", "7 semitones."],
    ["Complement of a major third?", "A minor sixth (together they make an octave)."],
    ["Whole-tone scale?", "Six notes, all whole steps apart — no pull to a tonic."],
    ["Debussy's 'Voiles' (Préludes, Book 1)?", "Built mostly on the whole-tone scale."],
  ], [
    q("Semitones in a major third?", ["3", "4", "5", "7"], 1, "Major third = 4."),
    q("The complement of a perfect fourth?", ["Perfect fifth", "Sixth", "Third", "Octave"], 0, "4th + 5th = octave."),
    q("A ninth is…", ["A compound second", "An augmented octave", "A major seventh", "A tritone"], 0, "An octave plus a second."),
  ], { terms: ["interval", "whole-tone", "tritone"], composers: ["debussy", "strauss"] }),

  L(12, "Melody", "Melody is any succession of sounds; a theme can even be a rhythm or a mood. Four kinds: word melody, vocal melody, vocally conceived instrumental melody, instrumental melody. Pitches build motives, motives build themes.", ["ave-maris", "chopin-fantaisie", "tchaik-vc"], [
    ["Melody, most broadly?", "Any succession of sounds."],
    ["The four kinds of melody?", "Word, vocal, vocally conceived instrumental, instrumental."],
    ["Word melody?", "Shaped by the words — chant is the classic case."],
    ["Motive?", "The smallest recognizable musical idea."],
    ["Instrumental melody?", "Exploits what an instrument does well — leaps, speed — rather than what's singable."],
    ["What made vocal and instrumental melody flower?", "17th-century opera."],
  ], [
    q("The smallest building block of a theme?", ["Phrase", "Motive", "Cadence", "Period"], 1, "Motives build phrases build themes."),
    q("Chant is an example of…", ["Instrumental melody", "Word melody", "Countermelody", "Periodic melody"], 1, "Its shape follows the text."),
    q("Which century saw melody flower through opera?", ["15th", "16th", "17th", "19th"], 2, "Opera was born around 1600."),
  ], { terms: ["motive", "theme"], composers: ["chopin", "tchaikovsky"] }),

  L(13, "Melody, Continued", "How motives make melodies stand on their own. Accompanimental melody, countermelody, and the two poles: periodic melody (balanced question-and-answer phrases) and continuous melody (Wagner's 'endless melody').", ["mozart-40", "tchaik-vc", "schoenberg-pierrot"], [
    ["Countermelody?", "A secondary melody that briefly shares the foreground."],
    ["Periodic melody?", "Balanced phrases in question-and-answer pairs (antecedent → consequent)."],
    ["Continuous melody?", "Melody that avoids clear phrase endings — Wagner's 'endless melody'."],
    ["Antecedent and consequent?", "Question phrase (ends open) and answer phrase (ends closed)."],
    ["Mozart's Fortieth opens with…", "A restless, sighing motive repeated over pulsing violas."],
  ], [
    q("Wagner's melody is best described as…", ["Periodic", "Continuous", "Word melody", "Alberti bass"], 1, "It flows without regular cadences."),
    q("Antecedent + consequent phrases make a…", ["Fugue", "Period", "Ostinato", "Cadenza"], 1, "A musical sentence."),
    q("A secondary melody briefly in the foreground?", ["Countermelody", "Ostinato", "Pedal point", "Drone"], 0, "Counter = against the main tune."),
  ], { terms: ["motive"], composers: ["mozart", "wagner", "schoenberg"] }),

  L(14, "Texture and Harmony, Part 1", "Texture: how many melodies and how they relate. Medieval musicians built polyphony; the 15th century invented composed homophony. Triads — major, minor, diminished, augmented — and inversions are the bricks of harmony.", ["beethoven-9", "leonin-alleluia"], [
    ["The three textures?", "Monophony (one line), polyphony (several independent lines), homophony (melody + accompaniment)."],
    ["Major triad?", "Root + major third + perfect fifth."],
    ["Diminished triad?", "Two minor thirds stacked."],
    ["Augmented triad?", "Two major thirds stacked."],
    ["In a major key, which triads are major?", "I, IV and V (ii, iii, vi minor; vii° diminished)."],
    ["Inversion?", "A chord with something other than its root in the bass."],
  ], [
    q("Two stacked major thirds make…", ["Major", "Minor", "Diminished", "Augmented"], 3, "Augmented: wide and unstable."),
    q("In a major key, the chord on the 5th degree is…", ["Major", "Minor", "Diminished", "Augmented"], 0, "The dominant is major."),
    q("The third of the chord in the bass?", ["Root position", "First inversion", "Second inversion", "Seventh chord"], 1, "Third in bass = first inversion."),
  ], { terms: ["monophony", "polyphony", "homophony", "triad", "inversion"] }),

  L(15, "Harmony, Part 2: Function, Tendency, and Dominance", "Functional tonality (c. 1500–1900) is tension and release — a metaphor for life. Dominant-function chords (V, V7, vii°, diminished seventh) pull home; harmonic and melodic minor exist to give minor a leading tone.", ["berlioz-fantastique"], [
    ["Functional tonality is about…", "Tension and release — dominant pulling back to tonic."],
    ["Leading tone?", "The 7th degree, a half step below the tonic, aching to resolve up."],
    ["Dominant seventh?", "A major triad on the 5th degree plus a minor seventh."],
    ["Harmonic minor?", "Natural minor with a raised 7th — to get a leading tone."],
    ["Melodic minor (ascending)?", "Raised 6th and 7th."],
    ["Diminished seventh chord?", "Stacked minor thirds: tense, ambiguous — the Romantics' 'horror' chord."],
  ], [
    q("Harmonic minor raises which degree?", ["3rd", "6th", "7th", "2nd"], 2, "To create a leading tone."),
    q("Which chord pulls hardest to the tonic?", ["Subdominant", "Dominant seventh", "Tonic", "Mediant"], 1, "V7 → I is the strongest resolution."),
    q("A diminished seventh chord is built from…", ["Minor thirds", "Major thirds", "Fourths", "Fifths"], 0, "Four notes, all a minor third apart."),
  ], { terms: ["dominant", "seventh-chord"], composers: ["berlioz"] }),

  L(16, "Harmony, Part 3: Progression, Cadence, and Modulation", "Progression is chord-to-chord motion; cadences are the punctuation (authentic, half, deceptive, plagal). Modulation — changing key — made big forms possible, where contrast of key matters as much as contrast of theme.", ["beethoven-3", "beethoven-waldstein"], [
    ["Authentic cadence?", "V → I: a full stop."],
    ["Half cadence?", "Ends on V: a comma — open."],
    ["Deceptive cadence?", "V → somewhere else (often vi): a surprise."],
    ["Plagal cadence?", "IV → I: the 'amen'."],
    ["Cadenza?", "A solo passage near a cadence, for a concerto soloist or singer to shine."],
    ["Why does modulation matter so much?", "Key contrast drives large forms like sonata form."],
  ], [
    q("The 'amen' cadence?", ["Authentic", "Plagal", "Half", "Deceptive"], 1, "IV → I."),
    q("V → vi is…", ["Deceptive", "Authentic", "Plagal", "Half"], 0, "It fakes the ending."),
    q("A phrase ending on V?", ["Half cadence", "Plagal", "Authentic", "Deceptive"], 0, "Open, like a comma."),
  ], { terms: ["cadence", "authentic-cadence", "half-cadence", "deceptive-cadence", "plagal-cadence", "modulation", "cadenza"], composers: ["beethoven"] }),
];

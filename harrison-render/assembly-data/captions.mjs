// Harrison — caption track for the 67.16 s Tagalog voiceover.
//
// Line spans are the measured speech spans from BLUEPRINT.md §1
// (ffmpeg silencedetect at -35 dB, rounded to 0.1 s). They are measured;
// the word timings inside each line are NOT. As the blueprint states (§0),
// caption timings inside a line are interpolated — here by syllable count
// (vowel groups, which track Tagalog syllables closely) with a small
// per-word cost, so longer words hold the caption longer than short ones.
//
// Six lines contain a measured internal pause (blueprint §1, "~" marks):
// lines 3, 18, 19, 25, 27, 30. Those lines carry explicit `segments`
// (speech before / after the pause). The pause position inside the line
// and the ~0.25 s pause width are estimates, as flagged in the blueprint;
// captions never span across a pause, so the gap shows on screen exactly
// where the narrator breathes.
//
// Captions are 1-3 words each, never overlap, and leave the inter-line
// pauses (~0.4-0.5 s) caption-free so the camera move can complete.

export const DURATION = 67.16;

// segments: [start, end, text] — only present on lines with an internal
// measured pause; otherwise the whole line is one segment.
export const LINES = [
  { n: 1,  start: 0.1,  end: 2.7,  text: "Isang barko ang lumubog sa ilalim ng dagat." },
  { n: 2,  start: 3.1,  end: 4.7,  text: "Labindalawa ang sakay nito." },
  { n: 3,  start: 5.2,  end: 7.1,  text: "Lahat inakalang patay na.",
    segments: [[5.2, 5.7, "Lahat"], [5.95, 7.1, "inakalang patay na."]] },
  { n: 4,  start: 7.5,  end: 8.7,  text: "Madaling araw noon." },
  { n: 5,  start: 9.1,  end: 11.1, text: "Si Harrison ay kusinero ng barko." },
  { n: 6,  start: 11.5, end: 14.2, text: "Nasa banyo siya nang biglang tumagilid ang barko." },
  { n: 7,  start: 14.6, end: 15.8, text: "Pumasok ang tubig." },
  { n: 8,  start: 16.2, end: 17.7, text: "Bumagsak ang barko sa ilalim." },
  { n: 9,  start: 18.0, end: 20.0, text: "Isang daang talampakan ang lalim." },
  { n: 10, start: 20.5, end: 22.9, text: "Nakulong si Harrison sa isang maliit na kwarto." },
  { n: 11, start: 23.4, end: 25.4, text: "May kaunting hangin sa itaas ng tubig." },
  { n: 12, start: 25.8, end: 27.5, text: "Iyon lang ang humihinga sa kanya." },
  { n: 13, start: 28.0, end: 28.7, text: "Madilim." },
  { n: 14, start: 29.0, end: 29.6, text: "Malamig." },
  { n: 15, start: 30.1, end: 32.3, text: "Isang bote lang ng soft drink ang meron siya." },
  { n: 16, start: 32.8, end: 34.2, text: "Lumipas ang isang araw." },
  { n: 17, start: 34.6, end: 35.6, text: "Lumipas ang dalawa." },
  { n: 18, start: 36.0, end: 37.9, text: "Ang hangin niya, paubos na.",
    segments: [[36.0, 37.0, "Ang hangin niya,"], [37.25, 37.9, "paubos na."]] },
  { n: 19, start: 38.4, end: 40.4, text: "Sa itaas, dumating ang mga diver.",
    segments: [[38.4, 39.2, "Sa itaas,"], [39.45, 40.4, "dumating ang mga diver."]] },
  { n: 20, start: 40.9, end: 42.6, text: "Hindi sila naghahanap ng buhay." },
  { n: 21, start: 43.0, end: 44.8, text: "Mga bangkay ang hinahanap nila." },
  { n: 22, start: 45.3, end: 47.1, text: "Apat na bangkay na ang nakuha nila." },
  { n: 23, start: 47.6, end: 49.8, text: "Pumasok ang isang diver sa loob ng barko." },
  { n: 24, start: 50.2, end: 51.9, text: "May nakita siyang kamay sa dilim." },
  { n: 25, start: 52.3, end: 54.2, text: "Akala niya, bangkay na naman.",
    segments: [[52.3, 53.2, "Akala niya,"], [53.45, 54.2, "bangkay na naman."]] },
  { n: 26, start: 54.7, end: 55.9, text: "Hinawakan niya ang kamay." },
  { n: 27, start: 56.3, end: 58.6, text: "At ang kamay, humawak pabalik.",
    segments: [[56.3, 57.2, "At ang kamay,"], [57.45, 58.6, "humawak pabalik."]] },
  { n: 28, start: 59.0, end: 60.3, text: "Buhay si Harrison!" },
  { n: 29, start: 60.7, end: 62.9, text: "Tatlong araw siya sa ilalim ng dagat." },
  { n: 30, start: 63.3, end: 66.9, text: "Ang lalaking hinanap bilang bangkay, pero natagpo ang buhay.",
    segments: [[63.3, 65.4, "Ang lalaking hinanap bilang bangkay,"],
               [65.65, 66.9, "pero natagpo ang buhay."]] },
];

// --- interpolation -------------------------------------------------------

// Tagalog syllables ≈ vowel groups ("hangin" -> a, i = 2; "paubos" -> au, o
// counted as 2 groups though spoken pa-u-bos; close enough for weighting,
// and the per-letter term below compensates for length).
function syllables(word) {
  const groups = word.toLowerCase().match(/[aeiou]+/g);
  return Math.max(1, groups ? groups.length : 1);
}

// Speaking-time weight of one word: syllables dominate, letters add a
// little, trailing punctuation adds a beat.
function wordWeight(word) {
  const letters = word.replace(/[^a-zA-Z]/g, "").length;
  let w = syllables(word) + 0.12 * letters + 0.25;
  if (/[.!?]$/.test(word)) w += 0.35;
  else if (/,$/.test(word)) w += 0.2;
  return w;
}

// Function words that read badly stranded at the end of a caption.
const DANGLING = new Set(["ang", "ng", "sa", "ay", "si", "mga", "nang", "na"]);

// Group a segment's words into captions of 1-3 words, aiming for ~5
// syllables per caption (a comfortable read at this narration pace) and
// avoiding a caption that ends on a dangling function word. Dynamic
// programming over group sizes keeps the whole segment balanced instead
// of stranding a lone short word at the end.
function groupWords(words) {
  const n = words.length;
  const cost = new Array(n + 1).fill(Infinity);
  const take = new Array(n + 1).fill(0);
  cost[n] = 0;
  for (let i = n - 1; i >= 0; i--) {
    for (let k = 1; k <= 3 && i + k <= n; k++) {
      const group = words.slice(i, i + k);
      const syl = group.reduce((s, w) => s + syllables(w), 0);
      let c = Math.abs(syl - 5) + cost[i + k];
      const last = group[group.length - 1].toLowerCase().replace(/[^a-z]/g, "");
      if (DANGLING.has(last) && i + k < n) c += 2.5;
      const first = group[0].toLowerCase().replace(/[^a-z]/g, "");
      if (["na", "ng", "ay"].includes(first) && i > 0) c += 2.2; // bad caption opener
      if (k === 1 && syl <= 2 && n > 1) c += 1.6; // avoid lone short words
      if (c < cost[i]) { cost[i] = c; take[i] = k; }
    }
  }
  const groups = [];
  for (let i = 0; i < n;) {
    const k = take[i] || 1;
    groups.push(words.slice(i, i + k));
    i += k;
  }
  return groups;
}

const round3 = (t) => Math.round(t * 1000) / 1000;

function buildCaptions() {
  const out = [];
  for (const line of LINES) {
    const segments = line.segments ?? [[line.start, line.end, line.text]];
    for (const [segStart, segEnd, segText] of segments) {
      const groups = groupWords(segText.split(/\s+/).filter(Boolean));
      const weights = groups.map((g) => g.reduce((s, w) => s + wordWeight(w), 0));
      const total = weights.reduce((s, w) => s + w, 0);
      let t = segStart;
      groups.forEach((group, i) => {
        const dur = (segEnd - segStart) * (weights[i] / total);
        const end = i === groups.length - 1 ? segEnd : t + dur;
        out.push({ start: round3(t), end: round3(end), text: group.join(" "), line: line.n });
        t = end;
      });
    }
  }
  return out;
}

export const CAPTIONS = buildCaptions();

// Caption active at time t (seconds), or null during a pause.
export function captionAt(t) {
  return CAPTIONS.find((c) => t >= c.start && t < c.end) ?? null;
}

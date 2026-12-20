# Sahod — Shot Timing Proposal

Narration 75.56s (ffprobe: pcm_s16le, 24kHz mono), 30fps, total frames = ceil(75.56×30) = **2267**. Word times from local faster-whisper (small, tl, word timestamps) aligned to the verbatim script; boundaries snapped to ffmpeg silencedetect pauses (noise=-35dB, d=0.25) where possible. Zero-gap: each shot ends where the next begins; frame ranges are [start, end). Emotional pacing 2–3.5s; two deliberate short punch beats (shots 24, 26) and the final hold carries the tail silence (last word ends 75.28s).

| # | Time (s) | Frames [start,end) | Dur (s/f) | Beat | Narration | Visual |
|---|---|---|---|---|---|---|
| 1 | 0.00–2.56 | 0–77 | 2.56s / 77f | Hook — hands/coins | Napansin mo ba? Ang sahod mo, | Coins/bills slip through open palms toward camera; hero watches, empty hands |
| 2 | 2.56–5.78 | 77–173 | 3.22s / 96f | Hindi nahahawakan / dumadaan | hindi mo na nahahawakan. Dumadaan lang ito sa kamay mo. | Last coin falls through fingers, slow push-in on empty palm |
| 3 | 5.78–9.16 | 173–275 | 3.38s / 102f | Payday phone | Araw ng sahod, binuksan mo ang cellphone mo. | Hero lifts phone, screen glow on face, tap to open banking app |
| 4 | 9.16–11.12 | 275–334 | 1.96s / 59f | Balance up | Nakita mo ang pumasok na pera. | Balance number counts up, brief hopeful smile, coins stack beside phone |
| 5 | 11.12–13.88 | 334–416 | 2.76s / 82f | Pinakawalan | Tapos, isa-isa mo itong pinakawalan. | Smile fades; finger taps send, first coins lift off the stack |
| 6 | 13.88–16.52 | 416–496 | 2.64s / 80f | Expenses leave 1 — renta/kuryente/tubig | Renta, kuryente, tubig, | Three coin groups fly out on each word to house, bulb, faucet icons |
| 7 | 16.52–19.20 | 496–576 | 2.68s / 80f | Expenses leave 2 — padala/tuition | padala kay nanay, tuition ng kapatid mo. | Coin group flies to nanay portrait, then to school bag/books |
| 8 | 19.20–22.22 | 576–667 | 3.02s / 91f | Drained <1hr | Wala pang isang oras, halos ubos na. | Clock hands spin one hour; stack collapses to a few coins |
| 9 | 22.22–25.38 | 667–761 | 3.16s / 94f | Staring at number | At ikaw, nakatingin lang sa natitirang numero sa screen. | Static hold, tiny balance on screen reflected in eyes, shoulders drop |
| 10 | 25.38–27.78 | 761–833 | 2.40s / 72f | Minsan, naiisip mo | Minsan, naiisip mo, | Slow zoom, hero looks up from phone into dark room |
| 11 | 27.78–30.30 | 833–909 | 2.52s / 76f | Para kanino | para kanino ba talaga ako nagtatrabaho? | Hero at desk/work clothes, thought silhouettes of family behind |
| 12 | 30.30–33.63 | 909–1009 | 3.33s / 100f | Lahat may natatanggap | Bakit parang lahat ay may natatanggap maliban sa akin? | Others receive glowing parcels around hero; hero's hands stay empty |
| 13 | 33.63–36.34 | 1009–1090 | 2.71s / 81f | Hindi ayaw tumulong | Hindi mo naman sinasabing ayaw mong tumulong. | Hero shakes head gently, reaches out to help anyway |
| 14 | 36.34–39.22 | 1090–1177 | 2.88s / 87f | Mahal mo sila | Mahal mo sila, kaya nga ginagawa mo ito. | Warm flash: hero hugging nanay / family, golden light |
| 15 | 39.22–41.66 | 1177–1250 | 2.44s / 73f | Gabing pagod | Pero may mga gabing pagod ka na | Night, hero slumps on bed edge, work bag drops to floor |
| 16 | 41.66–44.18 | 1250–1325 | 2.52s / 75f | Walang mabili | at wala kang mabili kahit para sa sarili mo. | Hero looks at small item in store window, pats empty pocket, walks on |
| 17 | 44.18–47.66 | 1325–1430 | 3.48s / 105f | Pakinggan mo / hindi nawawala | Pakinggan mo ito. Hindi nawawala ang sahod mo. | Tone shift: warm light rises, hero lifts head, coins glow instead of vanishing |
| 18 | 47.66–51.01 | 1430–1530 | 3.35s / 100f | Family table | Napupunta ito sa mga taong hindi makakakain kung wala ka. | Family eating together at table, steam, laughter, hero's coin becomes food |
| 19 | 51.01–53.68 | 1530–1610 | 2.67s / 80f | Bahay may ilaw | Sa bahay na may ilaw dahil sayo. | House at dusk, windows light up one by one |
| 20 | 53.68–56.96 | 1610–1709 | 3.28s / 99f | Kapatid aral | Sa kapatid mong nakakapag-aral dahil sayo. | Sibling in uniform with books, waves / studies under lamp |
| 21 | 56.96–59.52 | 1709–1786 | 2.56s / 77f | Nakalimutan | Pero may nakalimutan ka. | Beat: hero alone in frame, empty chair beside family table |
| 22 | 59.52–62.28 | 1786–1868 | 2.76s / 82f | Kasama ka | Kasama ka rin sa mga dapat mong buhayin. | Hero steps into the family circle / takes the empty chair |
| 23 | 62.28–65.26 | 1868–1958 | 2.98s / 90f | Magtira | Kahit maliit, magtira ka para sa sarili mo. | Hero sets one small coin aside into own jar, gentle smile |
| 24 | 65.26–67.16 | 1958–2015 | 1.90s / 57f | Hindi makasarili | Hindi yun pagiging makasarili. | Close-up, head shake turns to calm nod, jar glows softly |
| 25 | 67.16–70.45 | 2015–2114 | 3.29s / 99f | Makakapagpatuloy | Iyon ang dahilan kung bakit ka pa rin makakapagpatuloy bukas. | Sunrise, hero stands, stretches, walks toward morning light |
| 26 | 70.45–72.14 | 2114–2164 | 1.69s / 50f | Hindi ka ATM | Hindi ka ATM. | Punch beat: ATM silhouette behind hero cracks/fades, hero steps out of it |
| 27 | 72.14–75.56 | 2164–2267 | 3.42s / 103f | Tao ka rin / alagaan — final hold | Tao ka rin. At kasama ka sa mga dapat mong alagaan. | Final hold: hero with family, hand on own chest, warm light, slow push-in to end |

Total: 27 shots, 2267 frames, zero gaps/overlaps (verified: boundaries strictly increasing, last end = 2267).

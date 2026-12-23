#!/usr/bin/env bash
# Full mix: original voiceover (69.329s, natural speed, never retimed) +
# licensed Foley from audio-cues.json (used=true cues only).
# Speech stays clear by construction: VO gets a highpass + gentle
# compression, the whole Foley bus is sidechain-ducked under the VO,
# every cue is peak-probed and gain-staged to a per-category ceiling,
# and the finished mix is loudness-normalized in two passes
# (measure, then apply with measured values) behind a true-peak
# limiter. Outputs audio only; the coordinator muxes with video.
#   output/full-audio.m4a  (48kHz AAC 160k)
#   output/full-audio.wav  (48kHz PCM s16le, same mix)
# Overrides: VO_FILE= MIX_M4A= MIX_WAV= TARGET_LUFS= TRUE_PEAK_DB=
#   DUCK_THRESHOLD= DUCK_RATIO= DUCK_ATTACK_MS= DUCK_RELEASE_MS=
#   VO_GAIN= FOLEY_GAIN= MIX_PROBE_CUES=0 MIX_DRY_RUN=1 MIX_STRICT=1
set -euo pipefail
cd "$(dirname "$0")/.."
VO="${VO_FILE:-$HOME/workspace/user/files/ElevenLabs_2026-12-22T14_32_15_Mike_-_Animation__Explainers___Gaming_pvc_s50_sim75_v4.mp3}"
M4A="${MIX_M4A:-output/full-audio.m4a}"
WAV="${MIX_WAV:-output/full-audio.wav}"
TARGET_LUFS="${TARGET_LUFS:--14}"
TRUE_PEAK_DB="${TRUE_PEAK_DB:--1.0}"
LRA="${TARGET_LRA:-11}"
DUCK_THRESHOLD="${DUCK_THRESHOLD:-0.06}"
DUCK_RATIO="${DUCK_RATIO:-2.5}"
DUCK_ATTACK_MS="${DUCK_ATTACK_MS:-5}"
DUCK_RELEASE_MS="${DUCK_RELEASE_MS:-240}"
VO_GAIN="${VO_GAIN:-1.12}"
FOLEY_GAIN="${FOLEY_GAIN:-1.0}"
PROBE_CUES="${MIX_PROBE_CUES:-1}"
DRY_RUN="${MIX_DRY_RUN:-0}"
STRICT="${MIX_STRICT:-0}"
VERIFY="${MIX_VERIFY:-1}"
export TARGET_LUFS TRUE_PEAK_DB LRA DUCK_THRESHOLD DUCK_RATIO
export DUCK_ATTACK_MS DUCK_RELEASE_MS VO_GAIN FOLEY_GAIN
export PROBE_CUES DRY_RUN STRICT VERIFY
for tool in ffmpeg ffprobe python3; do
  command -v "$tool" >/dev/null 2>&1 || {
    echo "mix-full: missing required tool: $tool" >&2; exit 1; }
done
[ -f "$VO" ] || { echo "mix-full: missing voiceover: $VO" >&2; exit 1; }
[ -f audio-cues.json ] || { echo "mix-full: missing audio-cues.json" >&2; exit 1; }
mkdir -p output "$(dirname "$M4A")" "$(dirname "$WAV")"
VO_DUR="$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$VO")"
echo "mix-full: voiceover duration ${VO_DUR}s (expected 69.329s, never retimed)"
python3 - "$VO" "$M4A" "$WAV" <<'PY'
import json, math, os, re, subprocess, sys, tempfile
vo, m4a, wav = sys.argv[1:4]
DUR = 69.329
TARGET_LUFS = float(os.environ["TARGET_LUFS"])
TRUE_PEAK_DB = float(os.environ["TRUE_PEAK_DB"])
LRA = float(os.environ["LRA"])
DUCK_THRESHOLD = float(os.environ["DUCK_THRESHOLD"])
DUCK_RATIO = float(os.environ["DUCK_RATIO"])
DUCK_ATTACK = float(os.environ["DUCK_ATTACK_MS"])
DUCK_RELEASE = float(os.environ["DUCK_RELEASE_MS"])
VO_GAIN = float(os.environ["VO_GAIN"])
FOLEY_GAIN = float(os.environ["FOLEY_GAIN"])
PROBE_CUES = os.environ["PROBE_CUES"] != "0"
DRY_RUN = os.environ["DRY_RUN"] == "1"
STRICT = os.environ["STRICT"] == "1"
VERIFY = os.environ["VERIFY"] != "0"
LIMITER = round(10 ** (TRUE_PEAK_DB / 20.0), 4)
cues = [c for c in json.load(open("audio-cues.json"))["cues"] if c["used"]]
missing = [c["file"] for c in cues if not os.path.isfile(c["file"])]
if missing:
    print("mix-full: missing cue files:", sorted(set(missing)), file=sys.stderr)
    sys.exit(1)
if not cues:
    print("mix-full: no used cues in audio-cues.json", file=sys.stderr)
    sys.exit(1)

def run(cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True)

def channels(path):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams",
        "a:0", "-show_entries", "stream=channels", "-of", "csv=p=0", path])
    return int(out.decode().strip())

def probe_duration(path):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries",
        "format=duration", "-of", "csv=p=0", path])
    return float(out.decode().strip())

# Per-category peak ceilings (dBFS) for cue gain staging. Ambience beds
# sit far under speech, impacts may punch near the limiter, creature
# and water cues live in between. Cue volume from the JSON still
# applies on top, so authored balance is preserved, only tamed.
CATEGORY_PEAK_DB = {
    "ambience": -24.0, "impact": -7.0, "creature": -11.0,
    "water": -15.0, "movement": -16.0, "weather": -18.0,
    "prop": -13.0, "default": -14.0,
}
CATEGORY_RULES = [
    ("ambience", ("bed", "ambience", "crickets", "forest-wind")),
    ("impact", ("thud", "fall", "impact", "gunshot", "claw", "bite",
                "snap", "break", "shot")),
    ("creature", ("bear", "growl", "wolf", "howl", "cub")),
    ("water", ("river", "splash", "water", "mud")),
    ("weather", ("wind", "rain", "storm", "thunder")),
    ("movement", ("step", "gravel", "brush", "rustle", "drag",
                  "crawl", "cloth", "fabric")),
    ("prop", ("gate", "creak", "metal", "clank", "rifle", "wood")),
]

def cue_category(cue):
    hay = " ".join(str(cue.get(k, "")) for k in ("id", "beat", "file")).lower()
    for name, needles in CATEGORY_RULES:
        if any(n in hay for n in needles):
            return name
    return "default"

_peak_cache = {}
def excerpt_peak_db(path, start, dur):
    key = (path, round(start, 3), round(dur, 3))
    if key in _peak_cache:
        return _peak_cache[key]
    cmd = ["ffmpeg", "-v", "info", "-ss", str(start), "-t", str(dur),
           "-i", path, "-af", "volumedetect", "-f", "null", "-"]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    match = re.search(r"max_volume:\s*(-?[\d.]+) dB", proc.stderr)
    peak = float(match.group(1)) if match else None
    _peak_cache[key] = peak
    return peak

def staging_gain(cue):
    category = cue_category(cue)
    ceiling = CATEGORY_PEAK_DB[category]
    if not PROBE_CUES:
        return category, 1.0, None
    start = cue["excerptStartSec"] or 0
    peak = excerpt_peak_db(cue["file"], start, cue["durationSec"])
    if peak is None or peak <= -60.0:
        return category, 1.0, peak
    authored_db = 20.0 * math.log10(max(cue["volume"], 1e-6))
    excess_db = peak + authored_db - ceiling
    trim_db = -min(max(excess_db, 0.0), 12.0)
    return category, round(10 ** (trim_db / 20.0), 4), peak

def vo_chain():
    return ("aresample=48000,pan=stereo|c0=c0|c1=c0,"
            "highpass=f=65,"
            "equalizer=f=3200:width_type=o:width=1.2:g=1.5,"
            "acompressor=threshold=0.12:ratio=2.5:attack=8:release=180"
            ":makeup=1.4:knee=6,"
            f"volume={VO_GAIN}")

def cue_chain(cue, trim):
    ex = cue["excerptStartSec"] or 0
    dur = cue["durationSec"]
    pan = cue["pan"] or 0
    left = 1.0 if pan <= 0 else 1.0 - pan
    right = 1.0 if pan >= 0 else 1.0 + pan
    chain = [f"atrim={ex}:{ex + dur}", "asetpts=PTS-STARTPTS",
             "aresample=48000"]
    if channels(cue["file"]) == 1:
        chain.append(f"pan=stereo|c0={left:.3f}*c0|c1={right:.3f}*c0")
    else:
        chain.append(f"pan=stereo|c0={left:.3f}*c0|c1={right:.3f}*c1")
    if cue.get("lowpassHz"):
        chain.append(f"lowpass=f={cue['lowpassHz']}")
    category = cue_category(cue)
    if category in ("ambience", "weather", "movement"):
        chain.append("highpass=f=55")
    gain = round(cue["volume"] * trim * FOLEY_GAIN, 5)
    chain.append(f"volume={gain}")
    if cue["fadeInSec"]:
        chain.append(f"afade=t=in:d={cue['fadeInSec']}")
    if cue["fadeOutSec"]:
        fade_start = max(dur - cue["fadeOutSec"], 0)
        chain.append(f"afade=t=out:st={fade_start:.3f}:d={cue['fadeOutSec']}")
    delay = int(round(cue["startSec"] * 1000))
    chain.append(f"adelay={delay}|{delay}")
    return chain

def build_graph():
    inputs = ["-i", vo]
    filters = [f"[0:a]{vo_chain()},asplit=2[vo][vokey]"]
    labels = []
    staged = []
    for i, cue in enumerate(cues, start=1):
        inputs += ["-i", cue["file"]]
        category, trim, peak = staging_gain(cue)
        staged.append((cue["id"], category, peak, trim))
        chain = cue_chain(cue, trim)
        filters.append(f"[{i}:a]" + ",".join(chain) + f"[a{i}]")
        labels.append(f"[a{i}]")
    filters.append("".join(labels) +
        f"amix=inputs={len(labels)}:normalize=0:duration=first"
        ":dropout_transition=0[foley]")
    filters.append("[foley]highpass=f=40[foleyhp]")
    filters.append("[foleyhp][vokey]sidechaincompress="
        f"threshold={DUCK_THRESHOLD}:ratio={DUCK_RATIO}"
        f":attack={DUCK_ATTACK}:release={DUCK_RELEASE}"
        ":makeup=1:knee=6:detection=rms:link=average[ducked]")
    filters.append("[vo][ducked]amix=inputs=2:normalize=0"
        ":duration=first:dropout_transition=0[premix]")
    return inputs, filters, staged

def measure_loudnorm(path):
    cmd = ["ffmpeg", "-v", "info", "-i", path, "-af",
           f"loudnorm=I={TARGET_LUFS}:TP={TRUE_PEAK_DB}:LRA={LRA}"
           ":print_format=json", "-f", "null", "-"]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    blocks = re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", proc.stderr, re.S)
    if not blocks:
        return None
    return json.loads(blocks[-1])

def loudnorm_filter(measured):
    base = f"loudnorm=I={TARGET_LUFS}:TP={TRUE_PEAK_DB}:LRA={LRA}"
    if not measured:
        return base + ":linear=false"
    keys = [("measured_I", "input_i"), ("measured_TP", "input_tp"),
            ("measured_LRA", "input_lra"),
            ("measured_thresh", "input_thresh"),
            ("offset", "target_offset")]
    parts = [base]
    for arg, field in keys:
        parts.append(f"{arg}={measured[field]}")
    parts.append("linear=true")
    return ":".join(parts)

def volumedetect(path, extra=""):
    af = (extra + "," if extra else "") + "volumedetect"
    proc = subprocess.run(["ffmpeg", "-v", "info", "-i", path,
                           "-af", af, "-f", "null", "-"],
                          capture_output=True, text=True)
    mean = re.search(r"mean_volume:\s*(-?[\d.]+) dB", proc.stderr)
    peak = re.search(r"max_volume:\s*(-?[\d.]+) dB", proc.stderr)
    return (float(mean.group(1)) if mean else None,
            float(peak.group(1)) if peak else None)

def longest_silence(path):
    proc = subprocess.run(["ffmpeg", "-v", "info", "-i", path, "-af",
        "silencedetect=noise=-45dB:d=0.6", "-f", "null", "-"],
        capture_output=True, text=True)
    durations = [float(d) for d in
                 re.findall(r"silence_duration:\s*([\d.]+)", proc.stderr)]
    return max(durations) if durations else 0.0

def verify(path, label):
    problems = []
    dur = probe_duration(path)
    mean_db, peak_db = volumedetect(path)
    band_mean, _ = volumedetect(path, "bandpass=f=1600:width_type=o:width=2.2")
    loud = measure_loudnorm(path)
    silence = longest_silence(path)
    print(f"verify {label}: duration={dur:.3f}s mean={mean_db} dB "
          f"peak={peak_db} dB speech-band-mean={band_mean} dB "
          f"longest-silence={silence:.2f}s")
    if loud:
        print(f"verify {label}: integrated={loud['input_i']} LUFS "
              f"true-peak={loud['input_tp']} dBTP "
              f"LRA={loud['input_lra']} LU thresh={loud['input_thresh']}")
        if abs(float(loud["input_i"]) - TARGET_LUFS) > 1.5:
            problems.append(f"integrated loudness {loud['input_i']} LUFS "
                            f"off target {TARGET_LUFS} by >1.5")
        if float(loud["input_tp"]) > TRUE_PEAK_DB + 0.3:
            problems.append(f"true peak {loud['input_tp']} dBTP above "
                            f"ceiling {TRUE_PEAK_DB}")
    else:
        problems.append("loudnorm measurement unavailable")
    if abs(dur - DUR) > 0.15:
        problems.append(f"duration {dur:.3f}s differs from {DUR}s")
    if peak_db is not None and peak_db > -0.3:
        problems.append(f"sample peak {peak_db} dB too hot")
    if silence > 4.0:
        problems.append(f"longest silence {silence:.2f}s suggests a gap")
    for problem in problems:
        print(f"verify {label}: WARNING {problem}", file=sys.stderr)
    return problems

inputs, filters, staged = build_graph()
trimmed = [row for row in staged if row[3] < 0.999]
print(f"mix-full: {len(cues)} Foley cues + VO, "
      f"{len(trimmed)} cues gain-staged down to category ceilings")
for cue_id, category, peak, trim in trimmed[:12]:
    print(f"  staged {cue_id} [{category}] peak={peak} dB trim=x{trim}")
if DRY_RUN:
    print("mix-full: DRY RUN, filter graph follows, nothing rendered")
    print(";".join(filters))
    sys.exit(0)
tmpdir = tempfile.mkdtemp(prefix="mix-full-")
premix = os.path.join(tmpdir, "premix.wav")
premix_graph = ";".join(filters + [
    "[premix]alimiter=limit=0.98:attack=5:release=50:level=false"
    f":latency=true,atrim=0:{DUR},asetpts=PTS-STARTPTS[preout]"])
run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex",
     premix_graph, "-map", "[preout]", "-c:a", "pcm_s16le",
     "-ar", "48000", "-t", str(DUR), premix])
measured = measure_loudnorm(premix)
if measured:
    print(f"mix-full: premix measured {measured['input_i']} LUFS, "
          f"TP {measured['input_tp']} dBTP, LRA {measured['input_lra']}")
else:
    print("mix-full: premix loudnorm measure failed, single-pass fallback",
          file=sys.stderr)
final_chain = (f"{loudnorm_filter(measured)},aresample=48000,"
               f"alimiter=limit={LIMITER}:attack=5:release=50"
               ":level=false:latency=true,asetpts=N/SR/TB,apad,"
               f"atrim=0:{DUR},asetpts=PTS-STARTPTS,asplit=2[aout1][aout2]")
run(["ffmpeg", "-y", "-v", "error", "-i", premix, "-filter_complex",
     f"[0:a]{final_chain}", "-map", "[aout1]", "-c:a", "aac",
     "-b:a", "160k", "-ar", "48000", m4a,
     "-map", "[aout2]", "-c:a", "pcm_s16le", "-ar", "48000", wav])
print(f"mix-full: wrote {m4a} and {wav} "
      f"(target {TARGET_LUFS} LUFS, TP {TRUE_PEAK_DB} dBTP)")
problems = []
if VERIFY:
    problems += verify(wav, "wav")
    problems += verify(m4a, "m4a")
if STRICT and problems:
    print("mix-full: STRICT verification failed", file=sys.stderr)
    sys.exit(2)
PY
[ "$DRY_RUN" = "1" ] || echo "wrote $M4A and $WAV"
for f in "$M4A" "$WAV"; do
  [ "$DRY_RUN" = "1" ] && break
  echo "== $f"
  ffprobe -v error -show_entries format=duration \
    -show_entries stream=codec_name,sample_rate,channels \
    -of default=noprint_wrappers=1 "$f"
done
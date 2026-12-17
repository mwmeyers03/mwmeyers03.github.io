# Training and listening test

[Try the blind comparison](https://mwmeyers03.github.io/mixer/compare.html) · [Mix song 1](https://mwmeyers03.github.io/mixer/?recording=01) · [Mix song 10](https://mwmeyers03.github.io/mixer/?recording=10)

## Recording credits and scope

Music from *Extraordinary* by Tom McKenzie. [AlbumDB v1](https://doi.org/10.5281/zenodo.19683001) by Thomas McKenzie, Eloi Moliner Juanpere and Alec Wright, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [AES paper](https://aes.org/publications/elibrary/elibrary-page/?id=23185). The recording excerpts in `mixer/album` retain this attribution and license. Raw channels were grouped, summed to mono, trimmed, peak normalized and encoded as FLAC. The listening renders and stereo master excerpts were trimmed, faded and gain matched. Model weights, statistics and charts are derived from this dataset. No endorsement is implied.

This is a software extension of the student project. Songs 02 through 09 supplied 235 paired raw and mixed-dry tracks. Songs 01 and 10 were reserved before training. They include 37 pairs from the same artist and album. Results here measure transfer to new songs within that album. Independent artists, recording methods and styles remain untested.

## From recordings to a mix

The shared browser and training code takes up to 192 evenly spaced 50 ms windows. Active frames pass an energy threshold 26 dB below the loudest frame with a floor of −70 dBFS. Up to 60 frames contribute Hann-windowed 2,048-point spectra. Features include relative spectral energy and variation across 18 bands, activity, envelope variation, crest factor and crossing rate. Absolute input RMS stays outside the predictors so arbitrary input gain need not identify an instrument.

We analyze non-overlapping 12-second excerpts and a separate whole-track summary. The last excerpt must last at least three seconds. Both raw and dry versions need at least 2.5% active frames and active RMS above −62 dBFS. This produced 2,223 training excerpts and 226 whole-track summaries. Multiple examples from a single take are correlated. Example weights scale inversely with the square root of the number of examples from that take.

A 56-tree Extra Trees classifier learns roles from dataset channel labels. A second 48-tree ensemble uses audio features and role to predict active level, broad spectral changes and crest change. Dry level targets are centered on each training song’s median and anchored at −25 dBFS. The program converts estimates to bounded fader, EQ and compressor settings. Average absolute stereo power imbalance by role informs pan distance, with a deterministic left/right distribution. Echo, style, masking, pan direction and live gain riding use rules. The source provides processed audio, so original console parameters are unknown.

**Limitations.** Both isolated lead vocal groups were classified as backing vocals in the audio-only excerpts. Training contains no bowed-string examples. Name hints and manual roles are available for corrections. Unknown roles still use a regression model fit on the available instruments. Each strip folds stereo to mono. Shorter uploads loop independently. For best results, upload synchronized, start-aligned mono stems of equal duration. Set roles, compare at matched monitor levels, then adjust by ear.

## Results

| Measure | Extraordinary, previous → new | It Ain’t Easy, previous → new |
| --- | ---: | ---: |
| Octave-band absolute error | 1.51 → 1.07 dB | 2.72 → 2.14 dB |
| One-second RMS envelope absolute error | 1.48 → 0.89 dB | 0.70 → 0.76 dB |
| Stereo side energy | 0 → 6.24% | 0 → 7.52% |
| Master side energy | 16.12% | 20.17% |
| Stem balance absolute error | 4.83 → 4.31 dB | 3.87 → 4.08 dB |

The comparison uses all 24 and 13 raw tracks respectively, summed by instrument into eight groups. The excerpt starts at 56 s or 152 s, chosen from raw audio by maximizing the sum of log mean-square energies across groups over 20 s. Peak normalization to 0.5 per group removes any original balance advantage from the inputs. Both models use Balanced at 100%, centered starting pan, no filename hints and no live riding. The previous model comes from commit `60b735c`. Both renders use the actual 44.1 kHz Web Audio graph. The new system includes pan estimation, so differences reflect the complete system. The master has additional processing beyond the mixer’s controls. Interactive remix values can vary with browser sample rate.

The three renders are matched to −20 LUFS with a constant gain measured using FFmpeg loudnorm. A 20 ms fade at each edge suppresses clicks. Measured loudness after quantization spans −20.01 to −20.00 LUFS. Octave-band error averages nine absolute differences from 32 Hz through 16,384 Hz. Envelope error averages the absolute differences between corresponding one-second RMS levels in dB. Side energy is the energy of the orthonormal stereo difference signal divided by total stereo energy. The improvements in tonal balance do not establish subjective preference. The second song was less accurate on dynamics and stem balance.

Stem balance is a separate test on the original individual tracks. Compare the models’ active level targets with measured mixed-dry stem levels, remove one mean offset per song and model, then average absolute deviations in dB. It excludes fader limits and subsequent processing. One sparse tom stem failed the whole-track gate, leaving 23 and 13 eligible stems.

## Reproduction

Use a fresh working folder outside the checkout with `album.json` from [Zenodo metadata](https://zenodo.org/api/records/19683001), `stems_raw.zip`, `stems_mixed_dry.zip` and `masters_stereo.zip` from the dataset. The full archives and intermediate PCM files take tens of GB. Run with Python 3.12, NumPy 2.2.6, SciPy 1.15.3, scikit-learn 1.6.1, imageio-ffmpeg 0.6.0, Node 24, Playwright and Edge. The Node scripts need the Playwright module available. Ensure the repository contains the previous commit in its history. The example uses PowerShell with the repository path stored in `$repo`.

```powershell
$tools = Join-Path $repo 'tools/album'
python "$tools/extract.py"
node "$tools/features.cjs"
python "$tools/train.py"
python "$tools/clips.py"
node "$tools/evaluate.cjs"
node "$tools/render.cjs"
python "$tools/metrics.py"
```

The files to deploy are `album-model.js` under `mixer`, `results.js` under `mixer/album` and only the FLACs under `mixer/album/01` and `mixer/album/10`. Serve the website over HTTP for on-demand decoding. Run `node tools/verify.cjs` from the checkout. The simulation and model run in the browser and never send uploaded audio to a server.

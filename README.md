# Michael Meyers · Electrical engineering portfolio

Open `index.html` in a modern browser or serve this directory from a static host such as GitHub Pages. Keep the relative paths intact. All runtime libraries, fonts and examples are included. No build or package install is required.

## Navigation

The homepage links directly to Mechanical CAD and Mister Mixer. **All sections** opens the same directory from the homepage, project tools, course gallery and technical notes. Use Escape to dismiss it.

## Play the mixer

[Open the eight-channel desk](https://mwmeyers03.github.io/mixer/) and press **Play mix**. Select a strip, then solo it and change its EQ, pan, level, compression or echo. A stereo meter and two waveform taps show output, input and post-fader signals. The moving lights follow the selected route with time scaled for visibility. **Pin trace** opens the layout walkthrough.

The [assembled view](https://mwmeyers03.github.io/mixer/) combines all four boards with a functioning display and power switch, plus models of the Raspberry Pi 5 and RT-65B. Drag the [touchscreen](https://mwmeyers03.github.io/mixer/#layout=touch) faders vertically and the pan knobs horizontally. The red rocker pauses playback and preserves the mix. In the [exploded view](https://mwmeyers03.github.io/mixer/#layout=exploded), adjust separation or choose **Inspect → Audio wiring** for a close-up of the four signal connections. The digital wires extend the normally mated board headers to show data direction. Indicator glow and cable paths are illustrative. The assembled view shows the solder side of the Raspberry Pi as photographed. Inspecting the Pi reveals the component side. The enclosure adapts dimensions from Fusion v3 cutouts to the final report’s approximate footprint. Use the separate CAD viewer for the original revision geometry.

The demo synthesizes an original 100 BPM loop locally. Choose **Load audio** on any strip to replace its part with your own mono or stereo file. The Web Audio graph folds stereo input down to mono per strip. Files stay in the browser. **Save loop WAV** renders the 9.6 second demo at 48 kHz in 16-bit stereo. **Load stems** replaces the set with up to eight local recordings and mutes unused strips. Shorter tracks loop independently. **Save mix WAV** renders up to five minutes of the longest loaded file with the current mix frozen. **Restore demo** returns to the original set. The graph models a mixing workflow independently of the STM32 firmware.

### AI auto-mix

This browser experiment implements the senior design proposal’s volume balancing, instrument and genre effects, and masking reduction. The team’s final hardware did not include auto-mixing. Use **AI auto-mix** from the transport or **Auto** on the touchscreen. **Review channels** exposes the estimates, overrides, locks, input RMS and processing for each strip. Compare **Before** with **Auto** during playback. **Keep mix** commits the current values and ends live adjustment. **Undo** restores faders, EQ, compression, pan and echo. Auto pan starts with centered strips. Master, mute and solo remain manual.

[Compare the models against two stereo album masters](https://mwmeyers03.github.io/mixer/compare.html). The two tree ensembles were trained offline on 235 pairs of real raw and mixed tracks from eight songs on Tom McKenzie’s *Extraordinary*. The remaining two songs supply the level-matched blind comparison. The model improved spectral error on both samples. Dynamics and stem balance improved on one song and regressed on the other. Check lead vocals and string parts manually. See the [training report and reproduction scripts](tools/album/README.md).

The music and derived excerpts use [AlbumDB](https://zenodo.org/records/19683001) by Thomas McKenzie, Eloi Moliner Juanpere and Alec Wright under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The clips are grouped, cut, remixed and gain matched. Serve the site over HTTP to load these recordings. User files are analyzed locally.

A separate controller measures up to 192 windows per track. It applies bounded gain, prioritizes competing parts using spectral and temporal overlap, and selects compression and echo by dynamics and style. Live levels use the pre-fader signal to adjust gain in 1 dB steps within ±4 dB during playback. The meters are visual estimates. Waveform export takes a snapshot and omits subsequent level changes.

## Mechanical design

[Compare CAD revisions](https://mwmeyers03.github.io/cad/). Five Fusion panel profiles and two SolidWorks fin outlines use millimetres internally. Switch to **Drawing** to compare the fin revisions. The mixer overlays use only the two PCB patterns identified in the archived base design. The dimensional checks and modeling assumptions are documented below the viewer.

## Trace a channel through Mister Mixer

I led PCB layout for the UCF Group 14 mixer. The [four-board viewer](https://mwmeyers03.github.io/mixer/) uses our [KiCad files at revision 216d169](https://github.com/joshieyu/DigitalAudioMixer/tree/216d16900177022cc69e2584ac604e2f6f6fe3e2). The board outlines match the Edge Cuts files in each corresponding production archive.

| Assembly | Size in mm | Footprints | Track segments | Vias |
|---|---:|---:|---:|---:|
| [Analog front end](https://mwmeyers03.github.io/#board-analog) | 327.775 × 144.6 | 235 | 1,392 | 277 |
| [ADC / DAC](https://mwmeyers03.github.io/#board-adc) | 171.55 × 103.6 | 106 | 694 | 133 |
| [DSP controller](https://mwmeyers03.github.io/#board-dsp) | 130.825 × 58.775 | 46 | 467 | 91 |
| [Power supply](https://mwmeyers03.github.io/#board-power) | 65.25 × 45 | 42 | 180 | 180 |

Choose any of the eight inputs and a left or right line or headphone destination. **Trace path** follows the selected channel through the analog front end, ribbon, converters, STM32 and analog return. Select a pin link to open that net in the board inspector. **Stacked** places the DSP over the converter board. The power board has separate views for the positive preamp rail and four phantom feeds. The J14 to J1 pin 3 supply label differs between layouts. The model leaves it unresolved.

In the [individual analog layout](https://mwmeyers03.github.io/#board-analog), start on U16 and select AIN_1. The output of the SSM2019 reaches J11 pin 1 on the analog board. Use **Follow AIN_1** to jump to the mating J1 pin on the converter board. Pins 17 and 19 bring the stereo outputs back. **Find part** centers the selected footprint. Use Shift and drag to pan. **Back** shows the underside. The highlighted route projects both copper sides onto the visible face. **Layers** separates the four copper layers and the components. Use arrow keys to rotate and Escape to exit. Without WebGL the viewer draws a local 2D map.

The archive menu also exposes a combined audio layout and a DSP variant. These are separate design files. The four-board counts exclude both variants. Counts include mounting footprints. Routed lengths exclude via depth, planes and cables. Copper contours are quantized to 0.01 mm. Package bodies and silkscreen are illustrative. The source files are authoritative for engineering use.

## Coursework and RF

[Coursework](https://mwmeyers03.github.io/coursework/) connects nine topics to the case studies. Run a switching median filter on DSP board artwork, compare Canny edges, fit VCO measurements or change the cost model for a MIPS program. Text distinguishes original results, group work and new demonstrations.

The [RF lab](https://mwmeyers03.github.io/rf/) compares 34 archived HFSS transmission phases with a waveguide calculation. The separate QPSK experiment uses a synthetic notch and fixed noise for repeatable comparisons. Run `node --test rf/model.test.cjs` to check the model.

[![Synthetic QPSK packet near the notch](rf/preview.svg)](https://mwmeyers03.github.io/rf/#link)

## Project records

Use `#project-mixer`, `#project-sensor`, `#project-room`, or a project ID from `projects.js` to link to a case study. The report index is at `#reports`. Reports, team slides, extracts and project briefs have distinct labels. The public résumé omits the personal phone number. Mixer statistics come from the [final UCF design report](https://www.ece.ucf.edu/seniordesign/fa2024sp2025/g14/assets/finalFinalDocument-BVp5Kkur.pdf), including all ten latency measurements.

The AcousticLens studio works with an included sample. Live microphone input requires browser permission and an appropriate origin. The synthetic listening experiment at `#lab` is independent of the UCF research. Its [standalone repository](https://github.com/mwmeyers03/echo-identifiability) includes proofs, reproducible simulations and tests.

## Maintenance

The [technical notes](notes/index.html) pair all twelve case studies and the sixteen original reports, extracts, slides and briefs with seventeen follow-up analyses. Each article is static HTML with its own references. Browser calculations live in `notes/instruments.js`. The chart export reflects the selected settings. The printable layout keeps the current figure. Update `notes-map.js` when changing the report-to-article links. The [mixer audit](notes/mixer.html) preserves the reported SNR column and independently recomputes the ratios from Table 9.2.

- Edit the profile and timeline in `index.html`. Edit project and library metadata in `projects.js`.
- The two viewers share `board-model.js` and `pcb-data.js`. Run `node tools/verify.cjs` to check all 44 paths in `mixer/routes.js` and the portfolio assets. Project visualizations in `portfolio.js` use `records.js` and `assets/evidence/`.
- Keep the public résumé, preview image and metadata URLs up to date when changing hosts.
- Three.js, Inter, Space Grotesk and IBM Plex Mono are distributed with license files in `assets/`.


## Release checks

Press / to search work history, components, reports and experiments. Run `node tools/verify.cjs` from the repository root to check paths, assembly counts, ribbon pin assignments and timing data. After deployment, `node tools/verify.cjs --live` checks the public files against the working copy. The browser studio is a local snapshot of the [standalone release](https://github.com/mwmeyers03/AcousticLens-WebDSP/commit/adeb37b).
## Apps

The homepage Apps section and portfolio search include Picknight, FrameDeck, Nullscope and Daypace. Use the demo state for previews. Keep private libraries, financial data, credentials and recordings out of this repository.

On the live homepage, apps.js adds links to other public, enabled, non-fork GitHub Pages projects owned by mwmeyers03. Set the repository homepage to its default project Pages URL or leave it blank. The three featured apps work without the GitHub API. To feature an app with a screenshot and description, add a data-app article in index.html and a direct entry in the navigation.js directory. Search picks up the article automatically.

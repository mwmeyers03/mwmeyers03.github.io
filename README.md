# Michael Meyers · Electrical engineering portfolio

Open `index.html` in a modern browser or serve this directory from a static host such as GitHub Pages. Keep the relative paths intact. All runtime libraries, fonts and examples are included. No build or package install is required.

## Explore the board

The hero reconstructs UCF Group 14’s Mister Mixer DSP board from [the KiCad design](https://github.com/joshieyu/DigitalAudioMixer/tree/HEAD/Power_Supplies_DSP). The source board file has Git blob ID `0e6ea521e411b5f30ca6e95b1e4e69ce70be278c`. The generated data preserve placements, pad nets, via locations and 467 track segments in millimetres. Physical package models, screen printing and plane fills are illustrative. This is a viewer for the layout, not a fabrication file.

- Drag to rotate. Keyboard users can focus the board and use the arrow keys or Home.
- Choose the MCU, either crystal or any header. The inspector also lists every passive part.
- Choose a connected net. The readout sums segment lengths across copper layers without adding via depth or distances through pours. In trace view, front routes are highlighted in mint and rear routes in gold.
- Use Shift and drag to pan in the inspector. Use the mouse wheel or the zoom buttons to magnify the model. Escape closes the inspector.
- Without WebGL, a local rendering retains eight hotspots and the component and net data. The model respects reduced motion.

## Project records

Use `#project-mixer`, `#project-sensor`, `#project-room`, or a project ID from `projects.js` to link to a case study. The report index is at `#reports`. Reports, team slides, extracts and project briefs have distinct labels. The public résumé omits the personal phone number. Mixer statistics come from the [final UCF design report](https://www.ece.ucf.edu/seniordesign/fa2024sp2025/g14/assets/finalFinalDocument-BVp5Kkur.pdf), including all ten latency measurements.

The AcousticLens studio works with an included sample. Live microphone input requires browser permission and an appropriate origin. The synthetic listening experiment at `#lab` is independent of the UCF research. Its [standalone repository](https://github.com/mwmeyers03/echo-identifiability) includes proofs, reproducible simulations and tests.

## Maintenance

The [technical notes](notes/index.html) pair all twelve case studies and the sixteen original reports, extracts, slides and briefs with seventeen follow-up analyses. Each article is static HTML with its own references. Browser calculations live in `notes/instruments.js`. The chart export reflects the selected settings. The printable layout keeps the current figure. Update `notes-map.js` when changing the report-to-article links. The [mixer audit](notes/mixer.html) preserves the reported SNR column and independently recomputes the ratios from Table 9.2.

- Edit the profile and timeline in `index.html`. Edit project and library metadata in `projects.js`.
- The viewer in `board.js` reads `pcb-data.js`. Project visualizations in `portfolio.js` use `records.js` and `assets/evidence/`.
- Keep the public résumé, preview image and metadata URLs up to date when changing hosts.
- Three.js, Inter, Space Grotesk and IBM Plex Mono are distributed with license files in `assets/`.


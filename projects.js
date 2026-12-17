// Student work, lab projects and independent builds. Evidence paths are served locally.
const gh='https://github.com/', mine=gh+'mwmeyers03/', ucf='https://www.ece.ucf.edu/seniordesign/fa2024sp2025/g14/';
const projects=[
{
 id:'mixer',title:'Mister Mixer',date:'2024–25',type:'UCF · Senior design',categories:['Hardware','DSP'],tags:['KiCad','STM32H755','Audio'],
 summary:'I led the board layout as our team separated preamps from converters to address crosstalk. Our mixer averaged 10.76 ms of latency across ten trials.',
 intro:'Our five-person team built a digital mixer with eight channels and touchscreen controls. The team also developed an automatic mixing model separately. I led the hardware work, including PCB layout and the power, converter and amplifier schematics. I also contributed to DSP.',
 subtitle:'Why we separated the boards',
 detail:'Crosstalk on the first mixed-signal board pushed us to separate the analog preamps from the converters and connect them with a shielded ribbon cable. We redesigned the 36 V phantom supply twice to address ripple. Removing redundant capacitance stopped an oscillation after the DAC.',
 credit:'Joshua Yu led preamp and MCU schematic design, integration and DSP effects. Kevin Kurian worked on automixing, Juni Yeom on the UI and Srinilai Kankipati on communications.',
 stats:[['4 × 4 layers','Custom boards'],['10.76 ms','Mean latency'],['49.54 dB','Mean reported SNR']],
 media:[['160-0.jpg','The assembled mixer on the bench · UCF Group 14, Fig. 8.9'],['167-0.png','Trial 2 · 10.7064 ms between scope channels'],['155-0.png','Power supply routing'],['156-0.png','Analog front-end routing'],['157-0.png','ADC and DAC routing'],['159-0.png','STM32 controller routing'],['127-0.png','Design-stage system schematic'],['162-0.jpg','SSM2019 preamp bench setup'],['162-1.jpg','Preamp output on the oscilloscope'],['165-0.png','Idle noise measurement'],['165-1.png','1 kHz output measurement']],
 links:[['Play mixer','./mixer/index.html'],['Enclosure CAD','./cad/index.html'],['Hardware & tests · PDF','mixer-hardware.pdf'],['Demo video','https://www.youtube.com/watch?v=grOtNZUvr7Y'],['Full report',ucf+'assets/finalFinalDocument-BVp5Kkur.pdf'],['Team repo',gh+'joshieyu/DigitalAudioMixer'],['Trial data','mixer-bench.csv'],['SNR audit','mixer-audit.csv']]
},
{
 id:'room',title:'Neural Room Acoustics',date:'2026',type:'UCF · EEL 6812',categories:['AI & Vision','DSP'],tags:['PyTorch','LSTM','Audio DSP'],
 summary:'I trained a neural reverb model with a physical constraint on energy decay. Listen to the reference and prediction side by side.',
 intro:'Can a network predict how a room sounds from its dimensions, wall absorption and source and microphone positions? I implemented the model, physics-based loss terms and four-stage training schedule for our team’s experiment.',
 subtitle:'Building physics into the network',
 detail:'I accumulated negative softplus outputs so that predicted energy could only decrease over time. A differentiable feedback delay network turned those predictions into a reverberation tail. The architecture constrained energy, but individual reflections and clarity could still be wrong. We evaluated simulated rooms only.',
 credit:'With Tobiah Bower, Ryan Baumgartner and Jonah Sprandel. These four examples come from the saved April run. The presentation and public notebook include different runs.',
 stats:[['6','Frequency bands'],['16','Feedback delay lines'],['16 kHz','Sample rate']],
 media:[['@room','Remaining energy from the saved impulse responses · Sample 4'],['slides-5-Im11.png','Network architecture · Team presentation'],['rir_sample_4.png','Waveforms and decay curves · Sample 4'],['spectrogram_4.png','Time–frequency comparison · Sample 4'],['training_curves.png','Training curves from the saved run']],
 links:[['Study brief','room-brief.pdf'],['Team slides','rir-slides.pdf'],['Team notebook',gh+'jjsprandel/EEL6812_final_project'],['My implementation',mine+'RIR_Project'],['Evaluation method',mine+'RIR_Project/blob/master/study/METHODS.md']]
},
{
 id:'sensor',title:'Bioimpedance Readout',date:'2022–24',type:'UCF · NanoBioSensors lab',categories:['Hardware'],tags:['AD5933','I²C','BLE'],
 summary:'I helped isolate an I²C fault on a wearable sensor prototype. Inspect the copper layers behind our award-winning poster.',
 intro:'I worked on the electronics for a cardiac biosensor readout. Our aim was a compact wireless system. I integrated microsensors with microcontrollers and helped characterize sensing devices in the lab.',
 subtitle:'An I²C failure changed the design',
 detail:'The original board made it hard to isolate faults. We moved the AD5933 impedance analyzer onto a separate development board and tested communication with an nRF52840 Feather. The 3.3 V supply was present, but the analyzer did not acknowledge its address. That narrowed the investigation to the interface. Wireless readout remained a design goal at the poster milestone.',
 credit:'With Pablo Morales-Cruz, Maria Tregansin, Jorge Manrique Castro and Prof. Swaminathan Rajaraman. The 2023 MIST Center annual meeting recognized our team with a shared Best Poster award.',
 stats:[['40 × 40 mm','Analyzer layout'],['29','Placements'],['2023','Joint Best Poster']],
 media:[['mist-image9.png','Wearable readout concept · Original PCB rendering'],['mist-image14.png','Original system layout'],['mist-image15.png','Isolated AD5933 development board'],['mist-image16.png','I²C logic capture · Missing acknowledgment']],
 links:[['Project brief','sensor-brief.pdf'],['UCF award announcement','https://nanoscience.ucf.edu/rajaraman/news/']]
},
{
 id:'camera',title:'3D Camera Localization',date:'2026',type:'UCF · CAP 6419',categories:['AI & Vision'],tags:['MATLAB','DSAC','RANSAC'],
 summary:'I tested DSAC against RANSAC in MATLAB. At 80% incorrect matches, neither method had a correct pose to choose.',
 intro:'I implemented DSAC’s pose selection step in MATLAB. Both methods chose from the same pool of hypotheses, so differences in performance came from the selection strategy. I varied image noise, incorrect matches and the sampling budget.',
 subtitle:'Where the estimator breaks',
 detail:'With 35% of matches replaced, training reduced expected capped pose loss from 1.69 to 0.66 across 60 synthetic frames. In a separate 30-frame test at 60% replacements, RANSAC succeeded on 17 frames and DSAC had 49.5% expected success. At 80%, no candidate pool contained a correct solution.',
 stats:[['60','Main test frames'],['0.66 cm','Mean RANSAC center error'],['0.11°','Mean rotation error']],
 media:[['@camera','Outlier sweep · Pose success over 30 frames per setting'],['fig2_baseline.png','2D–3D matches and estimated poses'],['fig3_training.png','Expected loss and selection entropy'],['fig5_outliers.png','Outliers and six-point pool coverage'],['fig6_ablation.png','Hypothesis count and score temperature'],['fig7_additional.png','Image noise and clustered errors'],['fig8_failure.png','Candidate probabilities for one test frame']],
 links:[['Final study','dsac.pdf'],['Presentation','dsac-presentation.pdf'],['Main test CSV','comparison.csv']]
},
{
 id:'lens',title:'AcousticLens',date:'2026',type:'Independent · Audio',categories:['DSP','Software'],tags:['JavaScript','Web Audio','FFT'],
 summary:'I wrote the FFT and filter designer in JavaScript. Play two tones and watch the peak move from 440 Hz to 4 kHz.',
 intro:'I implemented a radix-2 FFT, inverse FFT, windowing and FIR design in JavaScript. The studio converts a drawn frequency response into filter coefficients and applies them to an audio stream.',
 subtitle:'Can the analyzer find the right note?',
 detail:'A six-second synthetic test of the original FFT used 2,048 samples per window at 48 kHz. The nearest bin to 440 Hz was 445.3125 Hz. All 16 note peaks landed within half a bin of their intended frequency. This offline check used a 5 ms hop. The live browser rate depends on the device.',
 stats:[['2,048','FFT length'],['23.44 Hz','Bin spacing at 48 kHz'],['16 / 16','Peaks within half a bin']],
 media:[['acoustic-lens.png','Waveform and spectrogram from the DSPCore verification run']],
 links:[['Launch studio','./acoustic-lens/index.html'],['Source',mine+'AcousticLens-WebDSP'],['Peak data','acoustic-lens.csv']]
},
{
 id:'rf',title:'38 GHz Notch Filter',date:'2024',type:'UCF · EEE 5555',categories:['Hardware'],tags:['Ansys HFSS','Keysight ADS','RF'],
 summary:'A band-pass design lost about 5 dB. We changed the topology and simulated more than 30 dB of rejection at 38 GHz.',
 intro:'Our team modeled a barium hexaferrite magnetostatic resonator on a shielded coplanar waveguide. We used the magnetic bias to tune resonance, then exported the one-port S-parameters from HFSS and fitted a lumped RLC model in ADS.',
 subtitle:'Where the simpler model fell short',
 detail:'The original third-order band-pass design had too much insertion loss. We reused the resonators in a band-stop circuit. Both simulations met the notch target near 38 GHz, but the full-wave model predicted additional rejection above 42 GHz. A fit near resonance did not capture that behavior.',
 credit:'Simulation study with Eli Couture and Nicolas Sayed. The results describe modeled circuits, with no fabricated-device measurements.',
 stats:[['38 GHz','Simulated notch'],['>30 dB','Rejection'],['200 Oe','Bias field change']],
 media:[['sa-BandStopComparison.png','Simulated S-parameters · Resonator and equivalent-circuit comparison'],['sa-hfssmodelresonaotr.png','HFSS geometry and one-port response'],['rf-Im6.png','Equivalent circuit in ADS']],
 links:[['Interactive RF lab','./rf/index.html'],['Design brief','filter-brief.pdf']]
},
{
 id:'qpsk',title:'QPSK Transceiver',date:'2026',type:'Independent · Communications',categories:['DSP','Software'],tags:['Python','NumPy','SciPy'],
 summary:'Moving the receiver by a quarter symbol took the error count from 44 to 3,403 in a 200,000-bit test at 8 dB.',
 intro:'I mapped pairs of bits to phase states, shaped the pulses with a root-raised-cosine filter and added white Gaussian noise. The receiver uses a matched filter before sampling and decoding each symbol.',
 subtitle:'Why zero errors can mislead',
 detail:'In a seeded reproduction of the link, 9 dB produced no errors, yet 10 dB produced one. The expected error count is very small at either setting. A longer run is needed to estimate that part of the curve reliably.',
 credit:'The downloadable NumPy reproduction fixes the channel seed at 2026 and the bit seed at 42. These plots come from that rerun.',
 stats:[['20,000','Bits per level'],['0.35','Roll-off factor'],['101','Filter taps']],
 media:[['qpsk.png','Matched filter output and bit error rate · Reproduction']],
 links:[['Test an RF notch','./rf/index.html#link'],['Run simulator','https://qpsk-sim.vercel.app/'],['Original code',mine+'QPSK-Baseband-Transceiver-Sim'],['Timing derivation',mine+'QPSK-Baseband-Transceiver-Sim/blob/main/TIMING.md'],['Timing sweep','timing.csv'],['Reproduction script','qpsk-reproduction.py'],['Sweep CSV','qpsk.csv']]
},
{
 id:'filter',title:'RLC Filter Bench Test',date:'2022',type:'UCF · Analog electronics',categories:['Hardware'],tags:['RLC','Oscilloscope','AC analysis'],
 summary:'Eight measurements on a breadboard filter reveal where component and load assumptions matter.',
 intro:'I built a band-pass filter with a 100 mH inductor and 0.5 µF capacitor. I varied the load and checked the output against the model at four frequencies with a nominal 10 V peak-to-peak input.',
 subtitle:'Look at the edges',
 detail:'At 200 Hz with a 30 kΩ load, the circuit model predicted 6.88 Vpp. The scope read 5.4 Vpp. The measurements met the targets at all four test frequencies, but they do not establish the response everywhere in between.',
 media:[['scope-30k-1000Hz.jpg','1 kHz test at the bench · 30 kΩ load'],['filter3-1.jpg','Breadboard build'],['filter2-1.png','Circuit schematic'],['filter3-0.png','AC sweep']],
 links:[['Bench brief','filter.pdf'],['Measurements CSV','filter.csv']]
},
{
 id:'color',title:'Image Colorization',date:'2025',type:'UCF · CAP 5415',categories:['AI & Vision'],tags:['U-Net','Pix2Pix','CIELAB'],
 summary:'I built a regression baseline and a conditional GAN to investigate why plausible colors get averaged away.',
 intro:'Given only brightness, a model can assign many plausible colors to the same object. I built a U-Net baseline, the CIELAB processing pipeline and a Pix2Pix training loop with a PatchGAN discriminator.',
 subtitle:'The limitation of pixel error',
 detail:'Our regression model often predicted brown and gray tones. The adversarial model produced richer color and reached 20.63 dB PSNR. Some plausible-looking colors were still wrong. The figure sets use different examples, so compare each prediction with the ground truth in its own row.',
 credit:'Team study with Dillon Sardarsingh and Alex Hatzilias.',
 media:[['report_gan_visuals.png','Conditional GAN · Input, prediction, ground truth'],['report_visuals.png','U-Net · Input, prediction, ground truth'],['report_gan_metrics.png','Adversarial training curves'],['report_metrics.png','Regression training curves']],
 links:[['Team report','color.pdf']]
},
{
 id:'perspective',title:'Perspective Correction',date:'2026',type:'UCF · CAP 6419',categories:['AI & Vision'],tags:['MATLAB','Homography','Geometry'],
 summary:'I used the tiled floor of UCF’s Student Union to recover the shape of the medallion without fitting the circle.',
 intro:'I used parallel lines and a square patch of floor tiles to rectify the plane. The medallion was an independent check. Its apparent axis ratio started at 1.762, jumped to 4.649 after the affine step and settled at 1.006 after metric recovery.',
 subtitle:'A second test at a pizza shop',
 detail:'I repeated the experiment on my own photograph of a square pizza. Using the crust as a geometric constraint brought the round tray’s axis ratio from 1.330 to 1.023. Objects off the tray’s plane remain distorted.',
 media:[['ucf-su.jpg','UCF Student Union · Course input image'],['ucf-features.png','Selected line constraints'],['ucf-affine.png','Affine step · Parallelism restored'],['ucf-metric.png','Metric step · Medallion axis ratio 1.006'],['../perspective.jpg','My photo · Tray ratio 1.330'],['../rectified.png','Corrected plane · Tray ratio 1.023']],
 links:[['Full analysis','rectification.pdf']]
},
{
 id:'msp430',title:'MSP430 Peripherals',date:'2024',type:'UCF · EEL 4742C',categories:['Hardware','Software'],tags:['Embedded C','SPI','I²C','UART'],
 summary:'Three embedded C labs connected a light sensor, a two-axis joystick and a color display to the same microcontroller platform.',
 intro:'I programmed an MSP430FR6989 to read light levels over I²C, then send the readings to a serial terminal over UART. In a second lab, I used two 12-bit ADC channels to read a joystick.',
 subtitle:'From sensor input to display output',
 detail:'A separate graphics lab drove a 128 × 128 pixel BoosterPack LCD over an 8 MHz SPI link. Pushbuttons controlled what the TI graphics library drew on screen. The diagram summarizes the three separate configurations.',
 media:[['msp430.png','Register and interface map reconstructed from the three lab reports']],
 links:[['Try UART','./coursework/index.html#embedded'],['Embedded systems brief','msp430.pdf'],['Related workshop fork',mine+'embedded_skills_series_1']]
},
{
 id:'forecast',title:'Net Worth Tracker',date:'2026',type:'Independent · Software',categories:['Software'],tags:['React','Electron','TypeScript'],
 summary:'A local financial planner that compares retirement dates and spending decisions against market simulations and historical returns.',
 intro:'I built a React and Electron tracker with editable cash flows and a separate TypeScript simulation engine. The updated planner connects recorded balances and budgets to saved scenarios, so a change in housing costs or retirement age flows through the same projection.',
 subtitle:'Checking the simulation',
 detail:'This test of the earlier TypeScript worker reproduces a constant-dollar withdrawal path for 125 overlapping 30-year windows from its dataset. It starts with a fictional balance of 100 units and uses 60% stocks, 40% bonds and a four-unit annual withdrawal adjusted for inflation. The plot shows percentiles of nominal balances across those windows.',
 media:[['cohorts.png','Normalized historical replay · Reproduction with fictional inputs']],
 links:[['Percentile data','cohorts.csv'],['Public source',mine+'networth-tracker']]
}
];

const library=[
 ['mixer-hardware','Mister Mixer · Design and bench tests','2025','Capstone report excerpt'],
 ['sensor-brief','Cardiac biosensor readout','2023','Research brief'],
 ['filter-brief','38 GHz magnetostatic filter','2024','RF design brief'],
 ['room-brief','Neural room acoustics','2026','Model and data brief'],
 ['rir-slides','Neural prediction of room impulse responses','2026','Team presentation'],
 ['dsac','Camera localization with DSAC and RANSAC','2026','MATLAB study'],
 ['dsac-presentation','Camera pose selection','2026','Presentation'],
 ['rectification','Affine and metric rectification','2026','Vision report'],
 ['color','Automatic image colorization','2025','Team report'],
 ['filter','Loaded RLC band-pass circuit','2022','Bench brief'],
 ['msp430','MSP430 sensor and display interfaces','2024','Embedded systems brief'],
 ['cnn','CIFAR-10 classification and YOLO object detection','2026','Deep learning report'],
 ['reber','Sequence classification, transformers and VAEs','2026','Deep learning report'],
 ['compression','Fourier and Haar image compression','2025','Image processing report'],
 ['restoration','Wiener filtering for image restoration','2025','Image processing report'],
 ['color-transfer','Color transfer in correlated color space','2025','Image processing report']
];


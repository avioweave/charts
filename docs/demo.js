// AvioWeave Charts demo: exercises the real public API (no reimplementation
// of chart math here — every pixel comes from @avioweave/charts itself).
import {
  resolveChartTheme,
  themeToChartColors,
  drawBarChart,
  drawLineChart,
  drawPieChart,
  drawScatterPlot,
  drawHeatmap,
  drawSpectrum,
  createChartSeries,
  createCategoryPoints,
  createXYPoints,
  sampleHeatmapGrid,
  DEFAULT_HEATMAP_RAMP,
  analyzeSpectrum,
  DEFAULT_FREQUENCY_BANDS,
  createTransitionController,
  createHitTargets,
  hitTestChart,
  buildChartDataTable,
  buildChartSummary,
} from './src/charts.js';

const W = 360;
const H = 220;

let theme = resolveChartTheme('midnight');
let colors = themeToChartColors(theme);

function retheme(name) {
  theme = resolveChartTheme(name);
  colors = themeToChartColors(theme);
}

// ---------------------------------------------------------------- bar chart
const barCanvas = document.getElementById('barCanvas');
const barLayoutSel = document.getElementById('barLayout');
const barOrientSel = document.getElementById('barOrient');
const barColorByCat = document.getElementById('barColorByCat');
const PHASES = ['Taxi', 'Climb', 'Cruise', 'Descent', 'Approach'];
const BAR_SERIES = [
  createChartSeries(
    'n172sp',
    createCategoryPoints('n172sp', PHASES, [1.1, 6.4, 9.2, 2.1, 1.6]),
    { name: 'N172SP' }
  ),
  createChartSeries(
    'n738ma',
    createCategoryPoints('n738ma', PHASES, [0.8, 5.1, 14.3, 3.0, 1.9]),
    { name: 'N738MA' }
  ),
];

function drawBar() {
  drawBarChart(
    barCanvas,
    {
      width: W,
      height: H,
      series: BAR_SERIES,
      layout: barLayoutSel.value,
      orientation: barOrientSel.value,
      colorByCategory: barColorByCat.checked,
    },
    {},
    colors
  );
}

// --------------------------------------------------------------- line/area
const lineCanvas = document.getElementById('lineCanvas');
const lineAreaChk = document.getElementById('lineArea');
const lineMarkersChk = document.getElementById('lineMarkers');
const lineKickBtn = document.getElementById('lineKick');
const lineSummaryEl = document.getElementById('lineSummary');
const lineTableEl = document.getElementById('lineTable');

const LEG_POINTS = 9;
function randomLeg() {
  const altitude = [];
  const airspeed = [];
  let alt = 3000 + Math.random() * 2000;
  let spd = 90 + Math.random() * 40;
  for (let i = 0; i < LEG_POINTS; i++) {
    alt += (Math.random() - 0.45) * 800;
    spd += (Math.random() - 0.5) * 12;
    altitude.push(Math.max(0, alt));
    airspeed.push(Math.max(40, spd));
  }
  return { altitude, airspeed };
}

const lineController = createTransitionController({
  transition: { duration: 900, easing: 'easeOutCubic' },
});
let lineLegIndex = 0;

function marksForLeg(leg) {
  const marks = [];
  leg.altitude.forEach((v, i) => marks.push({ id: `alt:${i}`, values: { y: v } }));
  leg.airspeed.forEach((v, i) => marks.push({ id: `spd:${i}`, values: { y: v } }));
  return marks;
}

lineController.update(marksForLeg(randomLeg()), performance.now());

function seriesFromFrame(frame) {
  const altPoints = [];
  const spdPoints = [];
  for (const mark of frame.marks) {
    const [kind, idxStr] = mark.id.split(':');
    const i = Number(idxStr);
    const point = { x: i, y: mark.values.y };
    if (kind === 'alt') altPoints[i] = point;
    else spdPoints[i] = point;
  }
  return [
    createChartSeries('altitude', createXYPoints('altitude', altPoints.map((p) => [p.x, p.y])), {
      name: 'Altitude (ft)',
    }),
    createChartSeries(
      'airspeed',
      // Scale airspeed (kts) up ~20x so it shares a visible range with altitude
      // on one y axis, purely a demo convenience, not a library concern.
      createXYPoints('airspeed', spdPoints.map((p) => [p.x, p.y * 20])),
      { name: 'Airspeed (kts x20)' }
    ),
  ];
}

function drawLine() {
  const frame = lineController.sample(performance.now());
  const series = seriesFromFrame(frame);
  drawLineChart(
    lineCanvas,
    { width: W, height: H, series, area: lineAreaChk.checked, markers: lineMarkersChk.checked },
    {},
    colors
  );

  const table = buildChartDataTable(series, { caption: 'Flight leg', xHeader: 'Waypoint' });
  const summary = buildChartSummary(series, {
    chartKind: 'line chart',
    title: `Flight leg ${lineLegIndex}`,
    unit: '',
  });
  lineSummaryEl.textContent = summary.text;
  lineTableEl.innerHTML = renderTable(table);
  return !frame.settled;
}

function renderTable(table) {
  // Safe: table.columns/rows come only from buildChartDataTable() over this
  // page's own numeric series (headers are our own "Altitude"/"Airspeed"
  // strings, cells are library-formatted numbers) -- nothing here is
  // user-supplied input.
  const head = `<tr>${table.columns.map((c) => `<th>${c.header}</th>`).join('')}</tr>`;
  const body = table.rows
    .map((row) => `<tr>${row.cells.map((cell) => `<td>${cell ?? '\u2013'}</td>`).join('')}</tr>`)
    .join('');
  return `<table><caption style="text-align:left;color:#9fd0ff">${table.caption}</caption>${head}${body}</table>`;
}

lineKickBtn.addEventListener('click', () => {
  lineLegIndex += 1;
  lineController.update(marksForLeg(randomLeg()), performance.now());
});

// -------------------------------------------------------------------- pie
const pieCanvas = document.getElementById('pieCanvas');
const pieHollowChk = document.getElementById('pieHollow');
const pieLegendChk = document.getElementById('pieLegend');
const TANK_LABELS = ['Left main', 'Right main', 'Aux', 'Reserve'];

function drawPie() {
  drawPieChart(
    pieCanvas,
    {
      width: W,
      height: H,
      layers: [{ values: [38, 36, 14, 12], labels: TANK_LABELS }],
      innerRadiusRatio: pieHollowChk.checked ? 0.55 : 0,
      legend: pieLegendChk.checked,
    },
    {},
    colors
  );
}

// ---------------------------------------------------------------- scatter
const scatterCanvas = document.getElementById('scatterCanvas');
const scatterTip = document.getElementById('scatterTip');
const SCATTER_SERIES = [
  createChartSeries(
    'approach',
    Array.from({ length: 40 }, (_, i) => {
      const airspeed = 60 + Math.random() * 50;
      const descent = -200 - (airspeed - 60) * 6 + (Math.random() - 0.5) * 120;
      return { id: `approach:${i}`, x: airspeed, y: descent };
    }),
    { name: 'Approach samples' }
  ),
];

function drawScatter() {
  drawScatterPlot(scatterCanvas, { width: W, height: H, series: SCATTER_SERIES }, {}, colors);
}

function scatterBounds() {
  const allX = [];
  const allY = [];
  for (const s of SCATTER_SERIES) for (const p of s.points) { allX.push(p.x); allY.push(p.y); }
  return {
    xMin: Math.min(...allX),
    xMax: Math.max(...allX),
    yMin: Math.min(...allY),
    yMax: Math.max(...allY),
  };
}

function scatterChartBounds() {
  // Same fixed padding drawScatterPlot's own getChartBounds resolves to.
  return { padding: { left: 36, right: 10, top: 10, bottom: 24 }, chartWidth: W - 46, chartHeight: H - 34 };
}

function scatterHitTargets() {
  const { xMin, xMax, yMin, yMax } = scatterBounds();
  const xRange = xMax - xMin || 1;
  const yRange = yMax - yMin || 1;
  const bounds = scatterChartBounds();
  return createHitTargets(
    SCATTER_SERIES,
    (point) => ({
      x: bounds.padding.left + ((point.x - xMin) / xRange) * bounds.chartWidth,
      y: H - bounds.padding.bottom - ((point.y - yMin) / yRange) * bounds.chartHeight,
    }),
    { radius: 7 }
  );
}

scatterCanvas.addEventListener('mousemove', (event) => {
  const rect = scatterCanvas.getBoundingClientRect();
  const position = {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
  const hit = hitTestChart(scatterHitTargets(), position, { maxDistance: 10 });
  if (!hit) {
    scatterTip.hidden = true;
    return;
  }
  scatterTip.hidden = false;
  scatterTip.style.left = `${(hit.target.x / W) * 100}%`;
  scatterTip.style.top = `${(hit.target.y / H) * 100}%`;
  scatterTip.textContent = `${hit.target.xValue.toFixed(0)} kt, ${hit.target.value.toFixed(0)} fpm`;
});
scatterCanvas.addEventListener('mouseleave', () => {
  scatterTip.hidden = true;
});

// --------------------------------------------------------------- heatmap
const heatCanvas = document.getElementById('heatCanvas');
const HEAT_COLS = 24;
const HEAT_ROWS = 14;
let heatTime = 0;

function drawHeat() {
  heatTime += 0.015;
  const values = sampleHeatmapGrid(
    (col, row) => {
      const nx = col / HEAT_COLS;
      const ny = row / HEAT_ROWS;
      const v =
        0.5 +
        0.5 *
          Math.sin(nx * 7 + heatTime * 1.3) *
          Math.cos(ny * 5 - heatTime * 0.8 + nx * 2);
      return Math.max(0, Math.min(1, v));
    },
    HEAT_COLS,
    HEAT_ROWS
  );
  drawHeatmap(
    heatCanvas,
    { width: W, height: H, values, columns: HEAT_COLS, rows: HEAT_ROWS, ramp: DEFAULT_HEATMAP_RAMP },
    colors
  );
}

// -------------------------------------------------------------- spectrum
const specCanvas = document.getElementById('specCanvas');
const specModeSel = document.getElementById('specMode');
const specPeakChk = document.getElementById('specPeak');
const specDbChk = document.getElementById('specDb');
const specLabelsChk = document.getElementById('specLabels');

const FFT_SIZE = 1024;
const SAMPLE_RATE = 44100;
const fakeFrequencyData = new Float32Array(FFT_SIZE / 2);
let specTime = 0;

function synthesizeFrequencyData() {
  specTime += 0.04;
  for (let i = 0; i < fakeFrequencyData.length; i++) {
    const freq = (i * SAMPLE_RATE) / FFT_SIZE;
    // A few moving "tones" plus a 1/f noise floor, in dB like a real analyser.
    const tone1 = Math.exp(-((freq - (220 + 120 * Math.sin(specTime))) ** 2) / (2 * 60 ** 2));
    const tone2 = Math.exp(-((freq - (1800 + 600 * Math.sin(specTime * 0.6))) ** 2) / (2 * 300 ** 2));
    const tone3 = Math.exp(-((freq - (4500 + 1500 * Math.cos(specTime * 0.9))) ** 2) / (2 * 800 ** 2));
    const noiseFloor = -70 - 10 * Math.log10(1 + freq / 200);
    const signal = (tone1 * 0.9 + tone2 * 0.6 + tone3 * 0.4) * 55;
    fakeFrequencyData[i] = Math.min(0, noiseFloor + signal + (Math.random() - 0.5) * 3);
  }
  return fakeFrequencyData;
}

function drawSpec() {
  const data = synthesizeFrequencyData();
  const snapshot = analyzeSpectrum(data, { sampleRate: SAMPLE_RATE, fftSize: FFT_SIZE, bands: DEFAULT_FREQUENCY_BANDS });
  drawSpectrum(
    specCanvas,
    {
      width: W,
      height: H,
      bands: snapshot.bands,
      mode: specModeSel.value,
      peakHold: specPeakChk.checked,
      dbScale: specDbChk.checked,
      labels: specLabelsChk.checked,
    },
    {},
    colors
  );
}

// ------------------------------------------------------------------ wiring
document.getElementById('theme').addEventListener('change', (e) => {
  retheme(e.target.value);
  drawBar();
  drawPie();
  drawScatter();
});
for (const id of ['barLayout', 'barOrient', 'barColorByCat']) {
  document.getElementById(id).addEventListener('change', drawBar);
}
for (const id of ['lineArea', 'lineMarkers']) {
  document.getElementById(id).addEventListener('change', drawLine);
}
for (const id of ['pieHollow', 'pieLegend']) {
  document.getElementById(id).addEventListener('change', drawPie);
}
for (const id of ['specMode', 'specPeak', 'specDb', 'specLabels']) {
  document.getElementById(id).addEventListener('change', drawSpec);
}

drawBar();
drawPie();
drawScatter();
// Paint once synchronously so the charts aren't blank before the first
// requestAnimationFrame tick (rAF is throttled/never fires on a backgrounded
// or non-visible tab, e.g. in headless checks).
drawLine();
drawHeat();
drawSpec();

function loop() {
  drawLine();
  drawHeat();
  drawSpec();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

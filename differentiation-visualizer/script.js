'use strict';

const FUNCTIONS = {
  square: {
    label: 'f(x) = x²', derivativeLabel: 'f′(x) = 2x',
    fn: x => x * x, derivative: x => 2 * x, domain: [-4, 4]
  },
  cube: {
    label: 'f(x) = x³', derivativeLabel: 'f′(x) = 3x²',
    fn: x => x * x * x, derivative: x => 3 * x * x, domain: [-2.5, 2.5]
  },
  sin: {
    label: 'f(x) = sin(x)', derivativeLabel: 'f′(x) = cos(x)',
    fn: x => Math.sin(x), derivative: x => Math.cos(x), domain: [-2 * Math.PI, 2 * Math.PI]
  },
  cos: {
    label: 'f(x) = cos(x)', derivativeLabel: 'f′(x) = −sin(x)',
    fn: x => Math.cos(x), derivative: x => -Math.sin(x), domain: [-2 * Math.PI, 2 * Math.PI]
  },
  exp: {
    label: 'f(x) = eˣ', derivativeLabel: 'f′(x) = eˣ',
    fn: x => Math.exp(x), derivative: x => Math.exp(x), domain: [-2, 2]
  },
  linear: {
    label: 'f(x) = 2x + 3', derivativeLabel: 'f′(x) = 2',
    fn: x => 2 * x + 3, derivative: () => 2, domain: [-4, 4]
  }
};

const COLORS = { curve: '#4267e8', tangent: '#16a98c', secant: '#e8943d', derivative: '#4267e8', point: '#17233c' };
const byId = id => document.getElementById(id);
const ui = {
  functionSelect: byId('function-select'),
  pointSlider: byId('point-slider'),
  hSlider: byId('h-slider'),
  pointOutput: byId('point-output'),
  hOutput: byId('h-output'),
  functionTitle: byId('function-title'),
  derivativeTitle: byId('derivative-title'),
  domainMin: byId('domain-min'),
  domainMax: byId('domain-max'),
  pointCoordinate: byId('point-coordinate'),
  slopeValue: byId('slope-value'),
  behaviorLabel: byId('behavior-label'),
  averageValue: byId('average-value'),
  distanceValue: byId('distance-value'),
  tangentToggle: byId('tangent-toggle'),
  secantToggle: byId('secant-toggle'),
  derivativeToggle: byId('derivative-toggle'),
  derivativeCard: byId('derivative-card'),
  playButton: byId('play-button'),
  playLabel: byId('play-label'),
  resetButton: byId('reset-button')
};

let activeFunction = FUNCTIONS.square;
let animationFrame = null;
let previousFrameTime = 0;
let lastRenderTime = 0;
let functionPlotReady = false;
let derivativePlotReady = false;

const plotConfig = {
  responsive: true,
  displayModeBar: false,
  scrollZoom: false,
  staticPlot: false
};

function formatNumber(value, digits = 2) {
  if (!Number.isFinite(value)) return 'undefined';
  const clean = Math.abs(value) < 0.5 * (10 ** -digits) ? 0 : value;
  return clean.toFixed(digits);
}

function domainLabel(value) {
  if (Math.abs(value / Math.PI - Math.round(value / Math.PI)) < 1e-8 && Math.abs(value) >= Math.PI) {
    const multiplier = Math.round(value / Math.PI);
    if (multiplier === 1) return 'π';
    if (multiplier === -1) return '−π';
    return `${multiplier < 0 ? '−' : ''}${Math.abs(multiplier)}π`;
  }
  return formatNumber(value, 0).replace('-', '−');
}

function currentPoint() {
  return Number(ui.pointSlider.value);
}

function currentH() {
  return Number(ui.hSlider.value);
}

function getQ(point, step = currentH()) {
  const min = activeFunction.domain[0];
  const max = activeFunction.domain[1];
  return point + step <= max ? point + step : Math.max(point - step, min);
}

function buildCurveTrace(fn, domain, name, color, width = 2.5) {
  const count = 280;
  const xs = Array.from({ length: count + 1 }, (_, index) => domain[0] + (domain[1] - domain[0]) * index / count);
  return {
    x: xs,
    y: xs.map(fn),
    type: 'scatter',
    mode: 'lines',
    name,
    line: { color, width, shape: 'spline', smoothing: 0.7 },
    hovertemplate: 'x = %{x:.3f}<br>y = %{y:.3f}<extra></extra>'
  };
}

function rangeFor(fn, domain, extraValues = []) {
  const values = [];
  for (let index = 0; index <= 120; index += 1) {
    const x = domain[0] + (domain[1] - domain[0]) * index / 120;
    const y = fn(x);
    if (Number.isFinite(y)) values.push(y);
  }
  values.push(...extraValues.filter(Number.isFinite));
  let low = Math.min(...values);
  let high = Math.max(...values);
  if (low === high) { low -= 1; high += 1; }
  const padding = (high - low) * 0.13;
  return [low - padding, high + padding];
}

function baseLayout(domain, yRange, height) {
  return {
    autosize: true,
    height,
    margin: { l: 47, r: 16, t: 9, b: 35 },
    paper_bgcolor: '#ffffff',
    plot_bgcolor: '#ffffff',
    showlegend: false,
    hovermode: 'closest',
    font: { family: 'DM Sans, sans-serif', color: '#758198', size: 10 },
    xaxis: {
      range: domain,
      title: { text: 'x', font: { size: 10, color: '#8792a5' }, standoff: 2 },
      gridcolor: '#f0f2f6',
      zerolinecolor: '#d9deea',
      linecolor: '#e8ebf1',
      tickfont: { size: 9 },
      tickvals: [-4, -2, 0, 2, 4].filter(value => value >= domain[0] && value <= domain[1]),
      automargin: true
    },
    yaxis: {
      range: yRange,
      title: { text: 'y', font: { size: 10, color: '#8792a5' }, standoff: 2 },
      gridcolor: '#f0f2f6',
      zerolinecolor: '#d9deea',
      linecolor: '#e8ebf1',
      tickfont: { size: 9 },
      automargin: true
    }
  };
}

function renderPlots() {
  if (!window.Plotly) {
    showPlotError();
    return;
  }
  const domain = activeFunction.domain;
  const a = currentPoint();
  const b = getQ(a);
  const fa = activeFunction.fn(a);
  const fb = activeFunction.fn(b);
  const slope = activeFunction.derivative(a);
  const average = b === a ? slope : (fb - fa) / (b - a);
  const tangentSpan = (domain[1] - domain[0]) / 4;
  const tangentDomain = [Math.max(domain[0], a - tangentSpan), Math.min(domain[1], a + tangentSpan)];
  const tangentValues = tangentDomain.map(x => fa + slope * (x - a));
  const secantValues = [fa, fb];

  const functionTraces = [buildCurveTrace(activeFunction.fn, domain, 'f(x)', COLORS.curve)];
  if (ui.tangentToggle.checked) {
    functionTraces.push({
      x: tangentDomain, y: tangentValues, type: 'scatter', mode: 'lines', name: 'Tangent',
      line: { color: COLORS.tangent, width: 2, dash: 'solid' },
      hovertemplate: 'Tangent<br>y = %{y:.3f}<extra></extra>'
    });
  }
  if (ui.secantToggle.checked) {
    functionTraces.push({
      x: [a, b], y: secantValues, type: 'scatter', mode: 'lines', name: 'Secant',
      line: { color: COLORS.secant, width: 2, dash: 'dash' },
      hovertemplate: 'Secant<br>y = %{y:.3f}<extra></extra>'
    });
  }
  functionTraces.push({
    x: [a, b], y: [fa, fb], type: 'scatter', mode: 'markers', name: 'P and Q',
    marker: { size: [10, 8], color: [COLORS.point, COLORS.secant], line: { color: '#ffffff', width: 2 } },
    hovertemplate: ['P (%{x:.3f}, %{y:.3f})', 'Q (%{x:.3f}, %{y:.3f})'],
    showlegend: false
  });

  const functionLayout = baseLayout(domain, rangeFor(activeFunction.fn, domain), 290);
  functionLayout.xaxis.tickvals = domain[1] <= 7 && domain[1] > 4
    ? [-2 * Math.PI, -Math.PI, 0, Math.PI, 2 * Math.PI]
    : [-4, -2, 0, 2, 4].filter(value => value >= domain[0] && value <= domain[1]);
  functionLayout.xaxis.ticktext = functionLayout.xaxis.tickvals.map(domainLabel);
  functionLayout.shapes = [{
    type: 'line', xref: 'x', yref: 'paper', x0: a, x1: a,
    y0: 0, y1: 1,
    line: { color: '#cbd3e2', width: 1, dash: 'dot' }
  }];

  const derivativeTraces = [
    buildCurveTrace(activeFunction.derivative, domain, 'f′(x)', COLORS.derivative, 2.5),
    {
      x: [a], y: [slope], type: 'scatter', mode: 'markers', name: 'Current slope',
      marker: { size: 11, color: COLORS.point, line: { color: '#ffffff', width: 2 } },
      hovertemplate: 'x = %{x:.3f}<br>f′(x) = %{y:.3f}<extra></extra>'
    }
  ];
  const derivativeLayout = baseLayout(domain, rangeFor(activeFunction.derivative, domain, [0]), 205);
  derivativeLayout.xaxis.tickvals = functionLayout.xaxis.tickvals;
  derivativeLayout.xaxis.ticktext = functionLayout.xaxis.ticktext;
  derivativeLayout.shapes = [{
    type: 'line', xref: 'x', yref: 'paper', x0: a, x1: a,
    y0: 0, y1: 1,
    line: { color: '#cbd3e2', width: 1, dash: 'dot' }
  }];

  const functionPromise = functionPlotReady
    ? Plotly.react('function-plot', functionTraces, functionLayout, plotConfig)
    : Plotly.newPlot('function-plot', functionTraces, functionLayout, plotConfig).then(() => { functionPlotReady = true; });
  const derivativePromise = derivativePlotReady
    ? Plotly.react('derivative-plot', derivativeTraces, derivativeLayout, plotConfig)
    : Plotly.newPlot('derivative-plot', derivativeTraces, derivativeLayout, plotConfig).then(() => { derivativePlotReady = true; });
  Promise.all([functionPromise, derivativePromise]).catch(error => {
    console.error('Unable to render the interactive graphs:', error);
    showPlotError();
  });

  updateReadouts(a, b, fa, fb, slope, average);
}

function showPlotError() {
  for (const id of ['function-plot', 'derivative-plot']) {
    const element = byId(id);
    element.innerHTML = '<div class="plot-error">The graphs could not load. Check your internet connection and reload the page.</div>';
  }
}

function updateReadouts(a, b, fa, fb, slope, average) {
  const distance = Math.hypot(b - a, fb - fa);
  ui.pointOutput.value = formatNumber(a);
  ui.pointOutput.textContent = formatNumber(a);
  ui.hOutput.value = formatNumber(currentH());
  ui.hOutput.textContent = formatNumber(currentH());
  ui.pointCoordinate.textContent = `(${formatNumber(a)}, ${formatNumber(fa)})`;
  ui.slopeValue.textContent = `f′(a) = ${formatNumber(slope)}`;
  ui.averageValue.textContent = formatNumber(average);
  ui.distanceValue.textContent = `P–Q distance: ${formatNumber(distance)} units`;

  if (Math.abs(slope) < 1e-9) {
    ui.behaviorLabel.textContent = 'Stationary · horizontal tangent';
  } else if (slope > 0) {
    ui.behaviorLabel.textContent = 'Increasing · positive slope';
  } else {
    ui.behaviorLabel.textContent = 'Decreasing · negative slope';
  }
}

function updateFunction() {
  activeFunction = FUNCTIONS[ui.functionSelect.value];
  const [min, max] = activeFunction.domain;
  ui.pointSlider.min = String(min);
  ui.pointSlider.max = String(max);
  ui.pointSlider.step = String((max - min) / 800);
  ui.pointSlider.value = String(Math.max(min, Math.min(max, 1)));
  ui.domainMin.textContent = domainLabel(min);
  ui.domainMax.textContent = domainLabel(max);
  ui.functionTitle.textContent = activeFunction.label;
  ui.derivativeTitle.textContent = activeFunction.derivativeLabel;
  renderPlots();
  updateRangeFill(ui.pointSlider);
}

function updateRangeFill(slider) {
  const min = Number(slider.min);
  const max = Number(slider.max);
  const value = Number(slider.value);
  const percentage = ((value - min) / (max - min)) * 100;
  slider.style.background = `linear-gradient(to right, #4267e8 0%, #4267e8 ${percentage}%, #e8ebf2 ${percentage}%, #e8ebf2 100%)`;
}

function stopAnimation() {
  if (animationFrame !== null) cancelAnimationFrame(animationFrame);
  animationFrame = null;
  previousFrameTime = 0;
  ui.playButton.setAttribute('aria-pressed', 'false');
  ui.playLabel.textContent = 'Animate h → 0';
  ui.playButton.querySelector('.play-icon').textContent = '▶';
}

function animateSecant(timestamp) {
  if (!animationFrame) return;
  if (!previousFrameTime) previousFrameTime = timestamp;
  const elapsed = timestamp - previousFrameTime;
  if (elapsed >= 45) {
    previousFrameTime = timestamp;
    const current = currentH();
    const next = Math.max(Number(ui.hSlider.min), current - 0.012);
    ui.hSlider.value = String(next);
    updateRangeFill(ui.hSlider);
    if (timestamp - lastRenderTime > 70 || next <= Number(ui.hSlider.min)) {
      lastRenderTime = timestamp;
      renderPlots();
    }
    if (next <= Number(ui.hSlider.min)) {
      stopAnimation();
      return;
    }
  }
  animationFrame = requestAnimationFrame(animateSecant);
}

function startAnimation() {
  if (currentH() <= Number(ui.hSlider.min) + 0.005) {
    ui.hSlider.value = ui.hSlider.max;
    renderPlots();
  }
  ui.playButton.setAttribute('aria-pressed', 'true');
  ui.playLabel.textContent = 'Pause animation';
  ui.playButton.querySelector('.play-icon').textContent = 'Ⅱ';
  previousFrameTime = 0;
  lastRenderTime = 0;
  animationFrame = requestAnimationFrame(animateSecant);
}

function resetControls() {
  stopAnimation();
  ui.functionSelect.value = 'square';
  ui.tangentToggle.checked = true;
  ui.secantToggle.checked = true;
  ui.derivativeToggle.checked = true;
  ui.derivativeCard.classList.remove('is-hidden');
  ui.hSlider.value = '1';
  updateFunction();
  ui.pointSlider.value = '1';
  updateRangeFill(ui.pointSlider);
  renderPlots();
  document.querySelectorAll('.answer-select').forEach(select => { select.value = ''; });
  document.querySelectorAll('.feedback').forEach(feedback => {
    feedback.textContent = '';
    feedback.className = 'feedback';
  });
}

const answers = [
  { select: 'answer-one', feedback: 'feedback-one', correct: 'increases', message: 'Correct! f′(x) = 2x, so the slope increases as x increases.' },
  { select: 'answer-two', feedback: 'feedback-two', correct: 'zero', message: 'Exactly. Since f′(x) = 2x, the derivative is zero at x = 0.' },
  { select: 'answer-three', feedback: 'feedback-three', correct: 'decreasing', message: 'That’s right. A negative slope means the function falls as x moves right.' }
];

function setupQuiz() {
  answers.forEach(item => {
    byId(item.select).addEventListener('change', event => {
      const feedback = byId(item.feedback);
      const selected = event.target.value;
      feedback.className = 'feedback';
      if (!selected) {
        feedback.textContent = '';
      } else if (selected === item.correct) {
        feedback.textContent = item.message;
        feedback.classList.add('correct');
      } else {
        feedback.textContent = 'Not quite — think about what the slope tells you as x moves to the right.';
        feedback.classList.add('incorrect');
      }
    });
  });
}

ui.functionSelect.addEventListener('change', () => {
  stopAnimation();
  updateFunction();
});
ui.pointSlider.addEventListener('input', () => {
  stopAnimation();
  updateRangeFill(ui.pointSlider);
  renderPlots();
});
ui.hSlider.addEventListener('input', () => {
  stopAnimation();
  updateRangeFill(ui.hSlider);
  renderPlots();
});
[ui.tangentToggle, ui.secantToggle].forEach(toggle => toggle.addEventListener('change', renderPlots));
ui.derivativeToggle.addEventListener('change', () => {
  ui.derivativeCard.classList.toggle('is-hidden', !ui.derivativeToggle.checked);
  if (ui.derivativeToggle.checked && window.Plotly) {
    requestAnimationFrame(() => Plotly.Plots.resize(byId('derivative-plot')));
  }
});
ui.playButton.addEventListener('click', () => {
  if (animationFrame !== null) stopAnimation();
  else startAnimation();
});
ui.resetButton.addEventListener('click', resetControls);
window.addEventListener('resize', () => {
  if (window.Plotly && functionPlotReady) {
    Plotly.Plots.resize(byId('function-plot'));
    if (derivativePlotReady && ui.derivativeToggle.checked) Plotly.Plots.resize(byId('derivative-plot'));
  }
});

setupQuiz();
updateFunction();
updateRangeFill(ui.hSlider);

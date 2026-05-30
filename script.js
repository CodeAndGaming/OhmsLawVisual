/* ============================================
   Ohm's Law Calculator - Logic & Animation
   ============================================ */

// --- State ---
let V = null, I = null, R = null;
let tab = 'circuit';
let animFrame = null;

// --- DOM references ---
const inp = {
  v: document.getElementById('inp-v'),
  i: document.getElementById('inp-i'),
  r: document.getElementById('inp-r')
};

const canvas = document.getElementById('viz');
const ctx = canvas.getContext('2d');
canvas.width  = 620;
canvas.height = 200;

// ============================================
// Utilities
// ============================================

/**
 * Format a number for display:
 * - >= 1000   → "1.23k"
 * - < 0.01    → "12.34m" (milli)
 * - otherwise → up to 4 decimal places
 */
function fmt(n) {
  if (n === null || isNaN(n)) return '—';
  if (Math.abs(n) >= 1000) return (n / 1000).toFixed(2) + 'k';
  if (Math.abs(n) < 0.01 && n !== 0) return (n * 1000).toFixed(2) + 'm';
  return parseFloat(n.toFixed(4)).toString();
}

// ============================================
// Calculator Logic
// ============================================

function solve() {
  const rv = inp.v.value.trim();
  const ri = inp.i.value.trim();
  const rr = inp.r.value.trim();

  const nv = rv === '' ? null : parseFloat(rv);
  const ni = ri === '' ? null : parseFloat(ri);
  const nr = rr === '' ? null : parseFloat(rr);

  let sv = nv, si = ni, sr = nr;
  let solved = '';

  // Determine which variable to solve
  if (nv !== null && ni !== null && nr === null) { sr = nv / ni;   solved = 'r'; }
  else if (nv !== null && nr !== null && ni === null) { si = nv / nr;   solved = 'i'; }
  else if (ni !== null && nr !== null && nv === null) { sv = ni * nr; solved = 'v'; }

  V = sv; I = si; R = sr;

  // Update card styles
  ['v', 'i', 'r'].forEach(k => {
    const card = document.getElementById('card-' + k);
    const input = inp[k];
    const rawVal = { v: rv, i: ri, r: rr }[k];

    card.classList.remove('active', 'solving');
    input.classList.remove('solved');

    if (rawVal !== '') card.classList.add('active');
    if (solved === k)  { card.classList.add('solving'); input.classList.add('solved'); }
  });

  // Update result display strip
  document.getElementById('disp-v').textContent = V !== null ? fmt(V) + ' V' : '—';
  document.getElementById('disp-i').textContent = I !== null ? fmt(I) + ' A' : '—';
  document.getElementById('disp-r').textContent = R !== null ? fmt(R) + ' Ω' : '—';

  // Fill in the solved input field
  if (solved === 'v') inp.v.value = parseFloat(V.toFixed(6));
  if (solved === 'i') inp.i.value = parseFloat(I.toFixed(6));
  if (solved === 'r') inp.r.value = parseFloat(R.toFixed(6));
}

// Attach input listeners
['v', 'i', 'r'].forEach(k => { inp[k].addEventListener('input', solve); });

// ============================================
// Tab Switching
// ============================================

function setTab(name) {
  tab = name;
  document.querySelectorAll('.tab-btn').forEach((btn, i) => {
    btn.classList.toggle('on', ['circuit', 'water'][i] === name);
  });
}

// ============================================
// Reset
// ============================================

function resetAll() {
  ['v', 'i', 'r'].forEach(k => {
    inp[k].value = '';
    inp[k].classList.remove('solved');
    document.getElementById('card-' + k).classList.remove('active', 'solving');
  });
  V = null; I = null; R = null;
  ['disp-v', 'disp-i', 'disp-r'].forEach(id => {
    document.getElementById(id).textContent = '—';
  });
}

// ============================================
// Animation Helpers
// ============================================

/** Electron speed based on current */
function getSpeed() {
  if (I === null || I === 0) return 0;
  return Math.min(Math.max(I / 10, 0.02), 1.2);
}

/** Bulb brightness based on power (V²/R) */
function getBrightness() {
  if (V === null || R === null) return 0.3;
  const power = V * V / (R || 1);
  return Math.min(Math.max(power / 100, 0.05), 1.0);
}

/** Pipe width inversely scales with resistance */
function getPipeWidth() {
  if (R === null) return 16;
  return Math.max(4, Math.min(28, 40 - R * 0.5));
}

/** Water flow speed based on current */
function getFlow() {
  if (I === null) return 0.3;
  return Math.min(Math.max(I / 5, 0.05), 1.2);
}

// ============================================
// Circuit Visualization
// ============================================

function drawCircuit(ts) {
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const spd = getSpeed();
  const br  = getBrightness();
  const pad = 40, top = 40, bot = h - 40;
  const mx = w / 2;

  // --- Wire frame ---
  ctx.strokeStyle = '#2a3450';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(pad, top);   ctx.lineTo(w - pad, top);
  ctx.lineTo(w - pad, bot);
  ctx.lineTo(pad, bot);
  ctx.lineTo(pad, top);
  ctx.stroke();

  // --- Battery label at top ---
  ctx.fillStyle = '#1e2535';
  ctx.beginPath(); ctx.roundRect(mx - 30, top - 22, 60, 20, 4); ctx.fill();
  ctx.strokeStyle = '#3a4a70'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#6b7a99';
  ctx.font = '11px Space Mono, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BATTERY', mx, top - 8);

  // --- Battery body (left side) ---
  const batH = 36, batW = 20;
  const bx = pad + 20, by = h / 2 - batH / 2;
  ctx.fillStyle = '#1e2535';
  ctx.beginPath(); ctx.roundRect(bx - batW / 2, by, batW, batH, 3); ctx.fill();
  ctx.strokeStyle = '#f06070'; ctx.lineWidth = 1.5; ctx.stroke();

  // Battery cell lines
  for (let li = 0; li < 3; li++) {
    const lw = li % 2 === 0 ? batW - 4 : batW - 10;
    const ly = by + 6 + li * (batH - 12) / 2;
    ctx.strokeStyle = li % 2 === 0 ? '#f06070' : '#3a4a70';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(bx - lw / 2, ly); ctx.lineTo(bx + lw / 2, ly); ctx.stroke();
  }
  ctx.fillStyle = '#f06070';
  ctx.font = '10px Space Mono, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(V !== null ? fmt(V) + 'V' : '?V', bx, by + batH + 14);

  // --- Resistor (center) ---
  const resX = mx - 35, resY = h / 2 - 12, resW = 70, resH = 24;
  ctx.fillStyle = '#1e2535';
  ctx.beginPath(); ctx.roundRect(resX, resY, resW, resH, 4); ctx.fill();
  ctx.strokeStyle = '#f0a04a'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#f0a04a';
  ctx.font = '10px Space Mono, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('R=' + (R !== null ? fmt(R) + 'Ω' : '?Ω'), mx, h / 2 + 4);

  // --- Light bulb (right side) ---
  const bulbX = w - pad - 20, bulbY = h / 2;
  if (br > 0.05) {
    const grad = ctx.createRadialGradient(bulbX, bulbY, 0, bulbX, bulbY, 30 * br);
    grad.addColorStop(0, `rgba(255,230,80,${br * 0.6})`);
    grad.addColorStop(1, 'rgba(255,200,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(bulbX, bulbY, 30 * br, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(bulbX, bulbY, 12, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255,220,60,${0.1 + br * 0.6})`; ctx.fill();
  ctx.strokeStyle = `rgba(255,200,50,${0.3 + br * 0.5})`; ctx.lineWidth = 1.5; ctx.stroke();
  // Filament lines
  ctx.beginPath();
  ctx.moveTo(bulbX - 4, bulbY + 2);
  ctx.lineTo(bulbX,     bulbY - 3);
  ctx.lineTo(bulbX + 4, bulbY + 2);
  ctx.strokeStyle = `rgba(255,220,60,${0.5 + br * 0.5})`; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#6b7a99';
  ctx.font = '10px Space Mono, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LOAD', bulbX, bulbY + 26);

  // --- Animated electron dots ---
  const totalPath = 2 * (w - 2 * pad) + 2 * (bot - top);
  const numDots   = Math.max(3, Math.floor(totalPath / 40));
  const seg1 = (w - 2 * pad) / totalPath;
  const seg2 = (bot - top)   / totalPath;
  const seg3 = (w - 2 * pad) / totalPath;
  const seg4 = (bot - top)   / totalPath;

  if (I !== null && I > 0) {
    for (let d = 0; d < numDots; d++) {
      const frac = ((d / numDots) + (ts * spd * 0.003)) % 1;
      let px, py;

      if (frac < seg1) {
        const f = frac / seg1;
        px = pad + f * (w - 2 * pad); py = top;
      } else if (frac < seg1 + seg2) {
        const f = (frac - seg1) / seg2;
        px = w - pad; py = top + f * (bot - top);
      } else if (frac < seg1 + seg2 + seg3) {
        const f = (frac - seg1 - seg2) / seg3;
        px = (w - pad) - f * (w - 2 * pad); py = bot;
      } else {
        const f = (frac - seg1 - seg2 - seg3) / seg4;
        px = pad; py = bot - f * (bot - top);
      }

      const alpha = 0.5 + 0.5 * Math.sin(d * 2.3 + ts * 0.005);
      ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(74,240,160,${alpha})`; ctx.fill();
    }
    ctx.fillStyle = '#4af0a0';
    ctx.font = '10px Space Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('I=' + fmt(I) + 'A', mx, bot + 16);
  } else {
    ctx.fillStyle = '#2a3450';
    ctx.font = '10px Space Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('I = ?', mx, bot + 16);
  }
}

// ============================================
// Water Analogy Visualization
// ============================================

function drawWater(ts) {
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const pw       = getPipeWidth();
  const flow     = getFlow();
  const pressure = V !== null ? Math.min(V / 30, 1) : 0.3;
  const py       = h / 2;

  // Reservoir dimensions
  const reservoirX = 30, reservoirW = 60, reservoirH = h - 60;
  const pipeStartX  = reservoirX + reservoirW;
  const pipeEndX    = w - 80;
  const restrictX   = (pipeStartX + pipeEndX) / 2 - 20;
  const restrictW   = 40;

  // --- Reservoir (represents voltage/pressure) ---
  const waterLevel = 0.2 + pressure * 0.65;
  const wy = reservoirX + 20 + (1 - waterLevel) * reservoirH;
  const wh = waterLevel * reservoirH;

  // Reservoir shell
  ctx.fillStyle = '#1a2040';
  ctx.beginPath(); ctx.roundRect(reservoirX, reservoirX + 20, reservoirW, reservoirH, 4); ctx.fill();
  ctx.strokeStyle = '#f06070'; ctx.lineWidth = 1.5; ctx.stroke();

  // Water fill
  const wgrad = ctx.createLinearGradient(0, wy, 0, wy + wh);
  wgrad.addColorStop(0, 'rgba(100,180,255,0.9)');
  wgrad.addColorStop(1, 'rgba(40,100,200,0.7)');
  ctx.fillStyle = wgrad;
  ctx.beginPath(); ctx.roundRect(reservoirX + 2, wy, reservoirW - 4, wh, 2); ctx.fill();

  // Animated water surface wave
  const waveY = wy + 4;
  ctx.strokeStyle = 'rgba(150,220,255,0.6)';
  ctx.lineWidth = 1; ctx.setLineDash([]);
  ctx.beginPath();
  for (let wx2 = reservoirX + 2; wx2 < reservoirX + reservoirW - 2; wx2 += 2) {
    const wy2 = waveY + Math.sin(wx2 * 0.3 - ts * 0.05) * 2;
    wx2 === reservoirX + 2 ? ctx.moveTo(wx2, wy2) : ctx.lineTo(wx2, wy2);
  }
  ctx.stroke();

  // Reservoir label
  ctx.fillStyle = '#f06070';
  ctx.font = '10px Space Mono, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PRESSURE', reservoirX + reservoirW / 2, h - 10);
  ctx.fillText(V !== null ? fmt(V) + 'V' : '?V', reservoirX + reservoirW / 2, h + 2);

  // --- Pipe ---
  const pipeY = py - pw / 2;
  ctx.fillStyle = '#1a2040';
  ctx.beginPath(); ctx.roundRect(pipeStartX, pipeY, pipeEndX - pipeStartX, pw, 2); ctx.fill();
  ctx.strokeStyle = '#2a3450'; ctx.lineWidth = 1; ctx.stroke();

  // --- Restriction (represents resistance) ---
  ctx.fillStyle = '#f0a04a';
  ctx.beginPath(); ctx.roundRect(restrictX, py - 3, restrictW, 6, 2); ctx.fill();
  ctx.strokeStyle = '#f0a04a'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#f0a04a';
  ctx.font = '10px Space Mono, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('R=' + (R !== null ? fmt(R) + 'Ω' : '?Ω'), restrictX + restrictW / 2, py + pw / 2 + 16);

  // --- Animated water drops (represent current) ---
  if (I !== null && I > 0) {
    const numDrops = Math.max(3, Math.floor(8 * Math.min(flow, 1)));
    for (let d = 0; d < numDrops; d++) {
      const frac  = ((d / numDrops) + (ts * flow * 0.002)) % 1;
      const dpx   = pipeStartX + frac * (pipeEndX - pipeStartX);
      const alpha = 0.6 + 0.4 * Math.sin(d * 1.7 + ts * 0.01);
      ctx.beginPath();
      ctx.ellipse(dpx, py, 3 * Math.min(flow, 1) + 1, 2, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(100,200,255,${alpha})`; ctx.fill();
    }
    ctx.fillStyle = '#4af0a0';
    ctx.font = '10px Space Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('FLOW: ' + fmt(I) + 'A', (pipeStartX + pipeEndX) / 2, py - pw / 2 - 8);
  } else {
    ctx.fillStyle = '#2a3450';
    ctx.font = '10px Space Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('flow = ?', (pipeStartX + pipeEndX) / 2, py - pw / 2 - 8);
  }

  // --- Spinning wheel (load / output) ---
  ctx.fillStyle = '#1a2040'; ctx.strokeStyle = '#2a3450'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(pipeEndX, py - 20, 40, 40, 3); ctx.fill(); ctx.stroke();
  const spinSpeed = I !== null ? Math.min(I / 3, 1.5) : 0;
  ctx.save();
  ctx.translate(pipeEndX + 20, py);
  for (let b = 0; b < 4; b++) {
    const ang  = (b * Math.PI / 2) + (ts * spinSpeed * 0.05);
    ctx.strokeStyle = 'rgba(100,200,255,0.7)';
    ctx.lineWidth   = 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 3,  Math.sin(ang) * 3);
    ctx.lineTo(Math.cos(ang) * 12, Math.sin(ang) * 12);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#6b7a99';
  ctx.font = '10px Space Mono, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('WHEEL', pipeEndX + 20, py + 28);
}

// ============================================
// Animation Loop
// ============================================

function loop(ts) {
  if (tab === 'circuit') drawCircuit(ts);
  else                   drawWater(ts);
  animFrame = requestAnimationFrame(loop);
}

// Kick off the animation
animFrame = requestAnimationFrame(loop);
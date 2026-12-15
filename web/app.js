// Glint Studio: the editor, the live picture and the "behind the dot" panel.
(() => {
  const $ = id => document.getElementById(id);

  const EXAMPLES = [
    {
      id: 'rings',
      title: 'Rings',
      blurb: 'Ripples spreading from the middle, bent by a slow wobble.',
      source: `# Colourful interference rings
let r = sqrt(x*x + y*y);
let warp = sin(3*x + t) * cos(3*y - t);
let wave = sin(14*r - 2*t + 2.5*warp);
let glow = exp(-1.2*r);
rgb(0.5 + 0.5*sin(wave + t) * glow + 0.2*glow,
    0.35 + 0.4*sin(wave + t + 2) * glow,
    0.55 + 0.45*sin(wave + t + 4))
`,
    },
    {
      id: 'orb',
      title: 'Orb',
      blurb: 'A lit ball over a checkered floor, with no 3D tools at all.',
      source: `# A lit sphere above a checkerboard floor, with no 3D library: just one formula per pixel
# Sphere: find the surface height z at this pixel, which is also the normal
let sx = x / 0.6;
let sy = (y - 0.15) / 0.6;
let d = 1 - sx*sx - sy*sy;
let inside = step(0, d);
let z = sqrt(max(0, d));
let light = max(0, 0.6*cos(t)*sx + 0.55*sy + 0.58*z);
let shine = exp(30 * (light - 1));
# Floor: perspective comes from dividing by the distance below the horizon
let depth = 1 / max(0.02, -0.05 - y);
let fx = floor(x * depth * 1.5);
let fz = floor(depth * 1.5 + t);
let check = abs(fx + fz - 2 * floor((fx + fz) / 2));
let fog = exp(-0.15 * depth);
let ground = step(y, -0.05);
let floorRed = mix(0.75, 0.15 + 0.75*check, fog);
let floorBlue = mix(0.95, 0.35 + 0.6*check, fog);
let skyRed = mix(0.75, 0.12, max(0, y));
let skyBlue = mix(0.95, 0.45, max(0, y));
rgb(mix(mix(skyRed, floorRed, ground), 0.12 + 0.85*light + shine, inside),
    mix(mix(skyRed + 0.08, floorRed, ground), 0.05 + 0.35*light + shine, inside),
    mix(mix(skyBlue, floorBlue, ground), 0.12 + 0.3*light + shine, inside))
`,
    },
    {
      id: 'silk',
      title: 'Silk',
      blurb: 'Waves fed into other waves until they fold like fabric.',
      source: `# Domain warping: feed sine waves into other sine waves to get flowing folds
let ax = x + 0.45*sin(2.3*y + t) + 0.1*sin(5*y);
let ay = y + 0.45*sin(1.9*ax - t);
let bx = ax + 0.35*sin(3.1*ay + 1.3*t);
let by = ay + 0.35*sin(2.7*bx);
let v = 0.5 + 0.5*sin(3*bx + 2*by);
let fold = 1 - abs(sin(4*by + 2*ax));
let crest = fold*fold*fold;
rgb(0.1 + 0.8*v*v + 0.35*crest,
    0.08 + 0.35*v + 0.4*crest,
    0.3 + 0.45*(1 - v) + 0.3*crest)
`,
    },
    {
      id: 'aurora',
      title: 'Aurora',
      blurb: 'Northern lights drifting over a starry night.',
      source: `# Northern lights over a starry sky
let band = y - 0.2 - 0.22*sin(1.7*x + 0.4*t) - 0.08*sin(4.3*x - 0.7*t);
let curtain = exp(-10*band*band) * step(-0.05, band + 0.4);
let rays = 0.7 + 0.3*sin(17*x + 1.5*t + 3*band);
let glow = curtain * rays;
# Stars: a scrambled number for each small square, and only the biggest ones shine
let star = fract(sin(floor(x*80)*12.99 + floor(y*80)*78.23) * 437.58);
let sky = step(0.992, star) * (1 - curtain) * (0.6 + 0.4*sin(5*t + 50*star));
rgb(0.02 + 0.35*glow*max(0, band + 0.3) + sky,
    0.03 + 0.85*glow + 0.05*max(0, -y) + sky,
    0.07 + 0.45*glow + 0.06*(1 - y) + sky)
`,
    },
    {
      id: 'tiles',
      title: 'Tiles',
      blurb: 'A slowly turning grid of dots that pulse in waves.',
      source: `# A turning grid of pulsing dots
let c = cos(0.25*t);
let s = sin(0.25*t);
let u = 4*(c*x - s*y);
let v = 4*(s*x + c*y);
let fu = fract(u) - 0.5;
let fv = fract(v) - 0.5;
let d = sqrt(fu*fu + fv*fv);
let pulse = 0.5 + 0.5*sin(1.3*(floor(u) + floor(v)) - 2.5*t);
let dot = step(d, 0.12 + 0.22*pulse);
let edge = exp(-60*abs(d - 0.12 - 0.22*pulse));
rgb(mix(0.06, 1.0, dot*pulse) + 0.3*edge,
    mix(0.07, 0.35 + 0.4*pulse, dot) + 0.2*edge,
    mix(0.12, 0.55 - 0.3*pulse, dot) + 0.4*edge)
`,
    },
    {
      id: 'trap',
      title: 'Divide by itself',
      blurb: 'Is anything divided by itself always 1? Not for zero.',
      source: `# Is "anything divided by itself" always 1?
# Cut the picture into stripes numbered -2, -1, 0, 1 ...
let stripe = floor(4 * x);
let ratio = stripe / stripe;
# If ratio were always 1, every stripe would look alike.
# Pin a dot in the dark stripe and look at ratio.
let glow = 0.5 + 0.5*sin(3*y + t);
rgb(ratio * glow, ratio * 0.45, ratio * (1 - glow) + 0.25)
`,
    },
    {
      id: 'start',
      title: 'Blank canvas',
      blurb: 'The simplest picture: colour comes straight from x, y and t.',
      source: `# Start here!
# x goes from left to right, y from bottom (-1) to top (1), t is time in seconds.
# Each of red, green and blue is a number from 0 to 1.
rgb(0.5 + 0.5*x, 0.5 + 0.5*y, 0.5 + 0.5*sin(t))
`,
    },
  ];

  const HELP = {
    sin: ['sin(a)', 'A wave that goes smoothly between -1 and 1.'],
    cos: ['cos(a)', 'The same wave as sin, shifted a quarter turn.'],
    exp: ['exp(a)', 'Grows fast for big a and fades towards 0 for negative a. Good for glows.'],
    sqrt: ['sqrt(a)', 'Square root. sqrt(x*x + y*y) is the distance from the middle.'],
    abs: ['abs(a)', 'Drops the minus sign: -3 becomes 3.'],
    floor: ['floor(a)', 'Rounds down: 2.7 becomes 2. Makes steps, stripes and grids.'],
    fract: ['fract(a)', 'Keeps only what comes after the point: 2.7 becomes 0.7. Makes repeating patterns.'],
    min: ['min(a, b)', 'The smaller of the two.'],
    max: ['max(a, b)', 'The bigger of the two. max(0, a) never goes below 0.'],
    step: ['step(edge, a)', '1 when a is at least edge, otherwise 0. A hard on/off switch.'],
    mix: ['mix(a, b, amount)', 'Blends from a (amount 0) to b (amount 1).'],
  };
  const BUILT_IN_HELP = {
    x: ['x', 'Left to right. 0 is the middle; the sides depend on how wide the picture is.'],
    y: ['y', 'Bottom to top, from -1 to 1.'],
    t: ['t', 'Time in seconds. Use it to make things move.'],
  };
  const LANGUAGE_HELP = [
    ['let name = …;', 'Gives part of the formula a name you can use further down.'],
    ['rgb(red, green, blue)', 'The colour of the dot. Always last. Each part is 0 to 1.'],
    ['+  -  *  /  ( )', 'Ordinary sums. * and / happen before + and -.'],
    ['# note', 'Anything after # is a note for people and is ignored.'],
  ];

  const LOOP = 20 * Math.PI; // the time slider wraps after about a minute

  const state = {
    exampleId: null,
    edited: false,
    probeFn: null,
    pixelFn: null,
    t: 0,
    speed: 1,
    quality: 1,
    playing: true,
    pointer: null,   // where the mouse is, in 0..1 of the stage
    pinned: null,    // a clicked spot, in 0..1 of the stage
    errorPos: null,
  };

  // ---------------------------------------------------------------- drawing

  const canvas = $('view');
  const stage = $('stage');
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  let glProgram = null;
  let uRes = null;
  let uTime = null;

  const VERTEX = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

  function setUpGL() {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    // one triangle that covers the whole screen
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  }

  function makeShader(type, text) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(log);
    }
    return shader;
  }

  function useGLSL(fragment) {
    const program = gl.createProgram();
    gl.attachShader(program, makeShader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, makeShader(gl.FRAGMENT_SHADER, fragment));
    gl.bindAttribLocation(program, 0, 'p');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program));
    }
    if (glProgram) gl.deleteProgram(glProgram);
    glProgram = program;
    gl.useProgram(program);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    uRes = gl.getUniformLocation(program, 'u_res');
    uTime = gl.getUniformLocation(program, 'u_t');
  }

  // Without WebGL the picture is drawn dot by dot in JavaScript, at a lower detail.
  function drawWithJS(target, fn, t) {
    const width = target.width;
    const height = target.height;
    const ctx = target.getContext('2d');
    const image = ctx.createImageData(width, height);
    const data = image.data;
    let next = 0;
    for (let row = 0; row < height; row++) {
      const y = (height - 1 - 2 * row) / height;
      for (let column = 0; column < width; column++) {
        const x = (2 * column + 1 - width) / height;
        const rgb = fn(x, y, t);
        data[next] = Glint.toByte(rgb[0]);
        data[next + 1] = Glint.toByte(rgb[1]);
        data[next + 2] = Glint.toByte(rgb[2]);
        data[next + 3] = 255;
        next += 4;
      }
    }
    ctx.putImageData(image, 0, 0);
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const scale = gl ? state.quality * ratio : state.quality * 0.35;
    let width = Math.max(1, Math.round(stage.clientWidth * scale));
    let height = Math.max(1, Math.round(stage.clientHeight * scale));
    const biggest = Math.max(width, height);
    if (biggest > 2560) {
      width = Math.round(width * 2560 / biggest);
      height = Math.round(height * 2560 / biggest);
    }
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  function draw() {
    if (gl) {
      if (!glProgram) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, state.t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (state.pixelFn) {
      drawWithJS(canvas, state.pixelFn, state.t);
    }
  }

  // ---------------------------------------------------------------- editor

  const textarea = $('source');
  const highlight = $('highlight');
  const gutter = $('gutter');

  const escape = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function paint(source, errorPos) {
    const tokens = Glint.tokenize(source, true);
    let html = '';
    let at = 0;
    let marked = false;
    tokens.forEach((token, i) => {
      if (token.type === 'end') return;
      html += escape(source.slice(at, token.pos));
      let cls = '';
      if (token.type === 'comment') cls = 'c';
      else if (token.type === 'number') cls = 'n';
      else if (token.type === 'symbol') cls = 's';
      else if (token.type === 'bad') cls = 'e';
      else if (token.text === 'let' || token.text === 'rgb') cls = 'k';
      else if (Glint.BUILT_IN.includes(token.text)) cls = 'b';
      else if (token.text in Glint.FUNCTIONS && tokens[i + 1] && tokens[i + 1].text === '(') cls = 'f';
      if (errorPos === token.pos) {
        cls += ' e';
        marked = true;
      }
      html += cls ? `<span class="${cls.trim()}">${escape(token.text)}</span>` : escape(token.text);
      at = token.pos + token.text.length;
    });
    html += escape(source.slice(at));
    if (errorPos !== null && !marked) html += '<span class="e"> </span>';
    highlight.innerHTML = html + '\n ';

    const lines = source.split('\n').length;
    const badLine = errorPos === null ? -1 : Glint.lineColumn(source, errorPos).line;
    let numbers = '';
    for (let n = 1; n <= lines; n++) {
      numbers += n === badLine ? `<span class="bad">${n}</span>\n` : n + '\n';
    }
    gutter.innerHTML = numbers + ' ';
    syncScroll();
  }

  function syncScroll() {
    highlight.scrollTop = textarea.scrollTop;
    highlight.scrollLeft = textarea.scrollLeft;
    gutter.scrollTop = textarea.scrollTop;
  }

  function showError(source, error) {
    const where = Glint.lineColumn(source, error.pos);
    $('error-where').textContent = `Line ${where.line}, column ${where.column}:`;
    $('error-text').textContent = error.message;
    $('error').hidden = false;
    $('status').className = 'status err';
    $('status-text').textContent = 'Error';
  }

  function clearError() {
    $('error').hidden = true;
    $('status').className = 'status ok';
    $('status-text').textContent = 'Live';
  }

  function compile(source) {
    let program;
    try {
      program = Glint.parse(source);
    } catch (error) {
      if (!(error instanceof Glint.GlintError)) throw error;
      state.errorPos = error.pos;
      paint(source, error.pos);
      showError(source, error);
      return false;
    }
    state.errorPos = null;
    paint(source, null);
    try {
      if (gl) useGLSL(Glint.toGLSL(program));
    } catch (error) {
      // The language is checked before this, so this only happens if the graphics card refuses
      showError(source, { pos: 0, message: 'the graphics card could not run this: ' + error.message });
      return false;
    }
    state.pixelFn = Glint.toJS(program);
    state.probeFn = Glint.toJS(program, true);
    clearError();
    draw();
    updateProbe();
    return true;
  }

  let compileTimer = 0;
  function onEdit() {
    clearTimeout(compileTimer);
    paint(textarea.value, null);
    compileTimer = setTimeout(() => compile(textarea.value), 120);
    if (!state.edited) {
      state.edited = true;
      setFileName();
    }
    remember();
  }

  function setFileName() {
    const name = state.exampleId || 'untitled';
    $('file-name').innerHTML = escape(name) + '.glint' + (state.edited ? '<span class="edited">edited</span>' : '');
  }

  function insert(text, cursorBack = 0) {
    textarea.focus();
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    textarea.setRangeText(text, start, end, 'end');
    const at = start + text.length - cursorBack;
    textarea.setSelectionRange(at, at);
    onEdit();
  }

  textarea.addEventListener('input', onEdit);
  textarea.addEventListener('scroll', syncScroll);
  textarea.addEventListener('keydown', event => {
    if (event.key === 'Tab' && !event.shiftKey) {
      event.preventDefault();
      insert('  ');
    } else if (event.key === 'Escape') {
      textarea.blur();
    }
  });

  function load(source, exampleId) {
    state.exampleId = exampleId;
    state.edited = false;
    textarea.value = source;
    textarea.scrollTop = 0;
    setFileName();
    compile(source);
    document.querySelectorAll('.ex').forEach(card => {
      card.classList.toggle('active', card.dataset.id === exampleId);
    });
    remember();
  }

  // ---------------------------------------------------------------- probe

  const probe = $('probe');
  const tip = $('tip');
  const pin = $('pin');

  function format(value) {
    if (Number.isNaN(value)) return '<span class="nan">not a number</span>';
    if (value === Infinity) return '<span class="inf">infinity</span>';
    if (value === -Infinity) return '<span class="inf">−infinity</span>';
    const negative = value < 0 || Object.is(value, -0);
    const text = Math.abs(value) >= 1e5 ? value.toExponential(2) : value.toFixed(3);
    return `<span class="val${negative ? ' neg' : ''}">${negative && !text.startsWith('-') ? '-' : ''}${text}</span>`;
  }

  function hex(rgb) {
    return '#' + rgb.map(v => Glint.toByte(v).toString(16).padStart(2, '0')).join('');
  }

  // A spot on the stage (0..1 across and down) in Glint's x and y
  function toXY(spot) {
    const aspect = stage.clientWidth / stage.clientHeight;
    return { x: (2 * spot.u - 1) * aspect, y: 1 - 2 * spot.v };
  }

  function updateProbe() {
    const spot = state.pinned || state.pointer;
    if (!spot || !state.probeFn) {
      tip.hidden = true;
      return;
    }
    const { x, y } = toXY(spot);
    const result = state.probeFn(x, y, state.t);
    const colour = hex(result.rgb);

    let html = '';
    const row = (name, value, extra = '') =>
      `<div class="row${extra}"><span class="name ${Glint.BUILT_IN.includes(name) ? 'b' : ''}">${escape(name)}</span>${format(value)}</div>`;
    html += row('x', x) + row('y', y) + row('t', state.t);
    result.vars.forEach(([name, value], i) => {
      html += row(name, value, i === 0 ? ' sep' : '');
    });
    const channels = ['red', 'green', 'blue'];
    const tints = ['#ff6b7a', '#5be3a1', '#6b9bff'];
    result.rgb.forEach((value, i) => {
      const width = Glint.toByte(value) / 2.55;
      html += `<div class="row${i === 0 ? ' sep' : ''}"><span class="name">${channels[i]}</span>` +
        `<span class="channel">${format(value)}<span class="meter"><i style="width:${width}%;background:${tints[i]}"></i></span></span></div>`;
    });
    html += `<div class="colour-row"><span class="sw" style="background:${colour}"></span><span class="hex">${colour}</span></div>`;
    probe.innerHTML = html;

    if (state.pointer && !state.pinned) {
      tip.hidden = false;
      tip.style.left = state.pointer.u * 100 + '%';
      tip.style.top = state.pointer.v * 100 + '%';
      const flipX = state.pointer.u > 0.75;
      const flipY = state.pointer.v > 0.85;
      tip.style.transform = `translate(${flipX ? 'calc(-100% - 14px)' : '14px'}, ${flipY ? 'calc(-100% - 14px)' : '14px'})`;
      tip.innerHTML = `<span class="sw" style="background:${colour}"></span>` +
        `<span><span class="xy">x</span> ${x.toFixed(2)} <span class="xy">y</span> ${y.toFixed(2)}</span>`;
    } else {
      tip.hidden = true;
    }
  }

  function clearProbe() {
    probe.innerHTML = '<p class="probe-empty">Point at any spot in the picture to see every number your formula worked out there.</p>';
  }

  function setProbeState() {
    const label = $('probe-state');
    if (state.pinned) {
      label.textContent = 'pinned · click the picture to unpin';
      label.className = 'probe-state pinned';
      pin.hidden = false;
      pin.style.left = state.pinned.u * 100 + '%';
      pin.style.top = state.pinned.v * 100 + '%';
    } else {
      label.textContent = state.pointer ? 'following the mouse' : 'hover the picture';
      label.className = 'probe-state';
      pin.hidden = true;
    }
  }

  function spotFrom(event) {
    const box = stage.getBoundingClientRect();
    return {
      u: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)),
      v: Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)),
    };
  }

  stage.addEventListener('pointermove', event => {
    if (event.target.closest('.icon-btn')) return;
    state.pointer = spotFrom(event);
    $('stage-hint').classList.add('gone');
    setProbeState();
    updateProbe();
  });
  stage.addEventListener('pointerleave', () => {
    state.pointer = null;
    setProbeState();
    if (state.pinned) updateProbe();
    else {
      tip.hidden = true;
      clearProbe();
    }
  });
  stage.addEventListener('click', event => {
    if (event.target.closest('.icon-btn')) return;
    state.pinned = state.pinned ? null : spotFrom(event);
    setProbeState();
    updateProbe();
  });

  // ---------------------------------------------------------------- time

  const play = $('play');
  const scrub = $('scrub');
  const timeValue = $('time-value');

  function setPlaying(playing) {
    state.playing = playing;
    play.classList.toggle('paused', !playing);
    play.title = playing ? 'Pause (Space)' : 'Play (Space)';
  }

  function showTime() {
    timeValue.textContent = state.t.toFixed(2);
    scrub.value = state.t;
    scrub.style.setProperty('--p', (state.t / LOOP) * 100 + '%');
  }

  play.addEventListener('click', () => setPlaying(!state.playing));
  scrub.addEventListener('input', () => {
    state.t = parseFloat(scrub.value);
    setPlaying(false);
    showTime();
    draw();
    updateProbe();
  });
  $('speed').addEventListener('change', event => { state.speed = parseFloat(event.target.value); });
  $('quality').addEventListener('change', event => {
    state.quality = parseFloat(event.target.value);
    resize();
    draw();
  });

  // ---------------------------------------------------------------- ambient glow

  const ambient = $('ambient');
  const ambientCtx = ambient.getContext('2d');
  let ambientFrame = 0;
  function updateAmbient() {
    try {
      ambientCtx.drawImage(canvas, 0, 0, ambient.width, ambient.height);
    } catch (error) {
      // the glow is only decoration
    }
  }

  // ---------------------------------------------------------------- main loop

  let last = performance.now();
  let fpsFrames = 0;
  let fpsSince = last;
  const fps = $('fps');

  function frame(now) {
    const seconds = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (state.playing && !document.hidden) {
      state.t = (state.t + seconds * state.speed) % LOOP;
      showTime();
      draw();
      if (state.pointer || state.pinned) updateProbe();
      fpsFrames++;
    }
    if (++ambientFrame % 8 === 0) updateAmbient();
    if (now - fpsSince > 1000) {
      fps.textContent = state.playing ? Math.round(fpsFrames * 1000 / (now - fpsSince)) + ' fps' : '';
      fpsFrames = 0;
      fpsSince = now;
    }
    requestAnimationFrame(frame);
  }

  // ---------------------------------------------------------------- gallery, palette, reference

  function buildGallery() {
    const cards = $('cards');
    EXAMPLES.forEach(example => {
      const card = document.createElement('button');
      card.className = 'ex';
      card.dataset.id = example.id;
      const lines = example.source.split('\n').filter(line => line.trim() && !line.trim().startsWith('#')).length;
      card.innerHTML = `<canvas width="256" height="160"></canvas>` +
        `<span class="ex-lines">${lines} line${lines === 1 ? '' : 's'}</span>` +
        `<div class="ex-body"><div class="ex-title">${escape(example.title)}</div><div class="ex-blurb">${escape(example.blurb)}</div></div>`;
      card.addEventListener('click', () => {
        load(example.source, example.id);
        setPlaying(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      cards.appendChild(card);
    });
    // Draw the little pictures one at a time so the page stays responsive
    let i = 0;
    const next = () => {
      if (i >= EXAMPLES.length) return;
      const example = EXAMPLES[i];
      const thumb = cards.children[i].querySelector('canvas');
      drawWithJS(thumb, Glint.toJS(Glint.parse(example.source)), 1.6);
      i++;
      setTimeout(next, 0);
    };
    setTimeout(next, 50);
  }

  function buildPalette() {
    const palette = $('palette');
    Object.keys(BUILT_IN_HELP).forEach(name => {
      const chip = document.createElement('button');
      chip.className = 'chip b';
      chip.textContent = name;
      chip.title = BUILT_IN_HELP[name][1];
      chip.addEventListener('click', () => insert(name));
      palette.appendChild(chip);
    });
    Object.keys(HELP).forEach(name => {
      const chip = document.createElement('button');
      chip.className = 'chip';
      chip.textContent = name;
      chip.title = HELP[name][0] + ': ' + HELP[name][1];
      chip.addEventListener('click', () => insert(name + '()', 1));
      palette.appendChild(chip);
    });
  }

  function buildReference() {
    const grid = $('reference');
    const add = ([code, text], cls = '') => {
      const item = document.createElement('div');
      item.className = 'ref';
      item.innerHTML = `<code class="${cls}">${escape(code)}</code><p>${escape(text)}</p>`;
      grid.appendChild(item);
    };
    LANGUAGE_HELP.forEach(entry => add(entry, 'k'));
    Object.values(BUILT_IN_HELP).forEach(entry => add(entry, 'b'));
    Object.values(HELP).forEach(entry => add(entry, 'f'));
  }

  // ---------------------------------------------------------------- share, save, remember

  const toast = $('toast');
  let toastTimer = 0;
  function say(text) {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  const encode = text => btoa(String.fromCharCode(...new TextEncoder().encode(text)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const decode = text => new TextDecoder().decode(
    Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));

  $('share').addEventListener('click', async () => {
    const url = location.href.split('#')[0] + '#code=' + encode(textarea.value);
    history.replaceState(null, '', url);
    try {
      await navigator.clipboard.writeText(url);
      say('Link copied. Anyone who opens it sees this formula.');
    } catch (error) {
      say('The link is in the address bar, ready to copy.');
    }
  });

  $('save').addEventListener('click', () => {
    draw();
    canvas.toBlob(blob => {
      if (!blob) return;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `glint-${state.exampleId || 'picture'}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      say('Picture saved.');
    });
  });

  $('fullscreen').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else stage.requestFullscreen?.();
  });

  $('try-trap').addEventListener('click', () => {
    const example = EXAMPLES.find(e => e.id === 'trap');
    load(example.source, example.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  let rememberTimer = 0;
  function remember() {
    clearTimeout(rememberTimer);
    rememberTimer = setTimeout(() => {
      try {
        localStorage.setItem('glint-studio', JSON.stringify({ source: textarea.value, id: state.exampleId, edited: state.edited }));
      } catch (error) {
        // remembering is only a convenience
      }
    }, 300);
  }

  function startingProgram() {
    const match = location.hash.match(/code=([\w-]+)/);
    if (match) {
      try {
        return { source: decode(match[1]), id: null, edited: true };
      } catch (error) {
        // a broken link falls through to the saved or default program
      }
    }
    try {
      const saved = JSON.parse(localStorage.getItem('glint-studio'));
      if (saved && typeof saved.source === 'string') return saved;
    } catch (error) {
      // nothing saved
    }
    return { source: EXAMPLES[0].source, id: EXAMPLES[0].id, edited: false };
  }

  document.addEventListener('keydown', event => {
    if (event.target === textarea || event.target.tagName === 'SELECT' || event.target.tagName === 'INPUT') return;
    if (event.key === ' ') {
      event.preventDefault();
      setPlaying(!state.playing);
    } else if (event.key === 'f' || event.key === 'F') {
      $('fullscreen').click();
    }
  });

  // ---------------------------------------------------------------- start

  if (gl) {
    setUpGL();
  } else {
    $('quality').disabled = true;
    say('Your browser has no WebGL 2, so the picture is drawn at lower detail.');
  }

  buildPalette();
  buildReference();
  buildGallery();
  resize();

  const first = startingProgram();
  load(first.source, first.id);
  if (first.edited) {
    state.edited = true;
    setFileName();
  }

  new ResizeObserver(() => {
    resize();
    draw();
  }).observe(stage);
  resize();
  setPlaying(true);
  showTime();
  requestAnimationFrame(frame);
})();

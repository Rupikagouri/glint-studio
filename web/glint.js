// Glint in the browser: the same language as src/, rewritten in JavaScript.
// parse() follows Lexer.java and Parser.java, so a program that works in one works in the other.
// toJS() and toGLSL() turn the tree into code the browser can run for every pixel.
const Glint = (() => {
  // name -> number of inputs, as in Op.inputs()
  const FUNCTIONS = {
    sin: 1, cos: 1, exp: 1, sqrt: 1, abs: 1, floor: 1, fract: 1,
    min: 2, max: 2, step: 2, mix: 3,
  };
  const BUILT_IN = ['x', 'y', 't'];

  class GlintError extends Error {
    constructor(message, pos) {
      super(message);
      this.pos = pos;
    }
  }

  const isDigit = c => (c >= '0' && c <= '9') || c === '.';
  const isLetter = c => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');

  // Step 1: split the text into tokens. Comments are kept so the editor can colour them.
  function tokenize(source, keepComments = false) {
    const tokens = [];
    let i = 0;
    while (i < source.length) {
      const c = source[i];
      const start = i;
      if (c === ' ' || c === '\n' || c === '\t' || c === '\r') {
        i++;
      } else if (c === '#') {
        while (i < source.length && source[i] !== '\n') i++;
        if (keepComments) tokens.push({ type: 'comment', text: source.slice(start, i), pos: start });
      } else if (isDigit(c)) {
        while (i < source.length && isDigit(source[i])) i++;
        tokens.push({ type: 'number', text: source.slice(start, i), pos: start });
      } else if (isLetter(c)) {
        while (i < source.length && isLetter(source[i])) i++;
        tokens.push({ type: 'name', text: source.slice(start, i), pos: start });
      } else if ('+-*/(),;='.includes(c)) {
        i++;
        tokens.push({ type: 'symbol', text: c, pos: start });
      } else {
        if (keepComments) {
          i++;
          tokens.push({ type: 'bad', text: c, pos: start });
        } else {
          throw new GlintError('unexpected character ' + c, start);
        }
      }
    }
    tokens.push({ type: 'end', text: 'end of program', pos: source.length });
    return tokens;
  }

  // Step 2: turn the tokens into a tree.
  function parse(source) {
    const tokens = tokenize(source);
    const variables = [...BUILT_IN];
    let current = 0;

    const peek = () => tokens[current];
    const nextIs = text => tokens[current].text === text;
    const expect = text => {
      if (!nextIs(text)) {
        throw new GlintError('expected ' + text + ' but found ' + peek().text, peek().pos);
      }
      current++;
    };
    const op = (name, args) => ({ kind: 'op', op: name, args });

    function sum() {
      let left = product();
      while (nextIs('+') || nextIs('-')) {
        const name = nextIs('+') ? 'add' : 'sub';
        current++;
        left = op(name, [left, product()]);
      }
      return left;
    }

    function product() {
      let left = unary();
      while (nextIs('*') || nextIs('/')) {
        const name = nextIs('*') ? 'mul' : 'div';
        current++;
        left = op(name, [left, unary()]);
      }
      return left;
    }

    function unary() {
      if (nextIs('-')) {
        current++;
        return op('neg', [unary()]);
      }
      return atom();
    }

    function atom() {
      const token = peek();
      if (token.type === 'number') {
        current++;
        // Java's Double.parseDouble rejects "." and "1.2.3", so we do too
        if (!/^(\d+\.?\d*|\.\d+)$/.test(token.text)) {
          throw new GlintError(token.text + ' is not a number', token.pos);
        }
        return { kind: 'number', value: parseFloat(token.text) };
      }
      if (nextIs('(')) {
        current++;
        const inside = sum();
        expect(')');
        return inside;
      }
      if (token.type === 'name') {
        current++;
        if (nextIs('(')) return functionCall(token);
        if (!variables.includes(token.text)) {
          throw new GlintError('unknown variable ' + token.text, token.pos);
        }
        return { kind: 'variable', name: token.text };
      }
      throw new GlintError('expected a value but found ' + token.text, token.pos);
    }

    function functionCall(name) {
      if (!(name.text in FUNCTIONS)) {
        throw new GlintError('unknown function ' + name.text, name.pos);
      }
      expect('(');
      const args = [sum()];
      while (nextIs(',')) {
        current++;
        args.push(sum());
      }
      expect(')');
      const inputs = FUNCTIONS[name.text];
      if (args.length !== inputs) {
        throw new GlintError(name.text + ' needs ' + inputs + ' input(s)', name.pos);
      }
      return op(name.text, args);
    }

    const program = { names: [], values: [], colours: [] };
    while (nextIs('let')) {
      current++;
      const name = peek();
      if (name.type !== 'name') throw new GlintError('expected a variable name', name.pos);
      if (variables.includes(name.text)) throw new GlintError(name.text + ' already exists', name.pos);
      current++;
      expect('=');
      program.names.push(name.text);
      program.values.push(sum());
      expect(';');
      variables.push(name.text);
    }

    expect('rgb');
    expect('(');
    program.colours[0] = sum();
    expect(',');
    program.colours[1] = sum();
    expect(',');
    program.colours[2] = sum();
    expect(')');

    const last = peek();
    if (last.type !== 'end') throw new GlintError('nothing should come after rgb(...)', last.pos);
    return program;
  }

  // ---- JavaScript: exact double maths, like Op.calculate ----

  function jsExpr(node) {
    if (node.kind === 'number') return '(' + node.value + ')';
    if (node.kind === 'variable') return 'v_' + node.name;
    const [a, b, c] = node.args.map(jsExpr);
    switch (node.op) {
      case 'add': return `(${a} + ${b})`;
      case 'sub': return `(${a} - ${b})`;
      case 'mul': return `(${a} * ${b})`;
      case 'div': return `(${a} / ${b})`;
      case 'neg': return `(-${a})`;
      case 'fract': return `F.fract(${a})`;
      case 'step': return `(${b} >= ${a} ? 1 : 0)`;
      case 'mix': return `F.mix(${a}, ${b}, ${c})`;
      default: return `Math.${node.op}(${node.args.map(jsExpr).join(', ')})`;
    }
  }

  const helpers = {
    fract: a => a - Math.floor(a),
    mix: (a, b, c) => a * (1 - c) + b * c,
  };

  // Returns f(x, y, t) -> [r, g, b]. With probe = true it returns every variable too.
  function toJS(program, probe = false) {
    const lines = ['"use strict";', 'const v_x = x, v_y = y, v_t = t;'];
    program.names.forEach((name, i) => {
      lines.push(`const v_${name} = ${jsExpr(program.values[i])};`);
    });
    const rgb = '[' + program.colours.map(jsExpr).join(', ') + ']';
    if (probe) {
      const vars = program.names.map(n => `[${JSON.stringify(n)}, v_${n}]`).join(', ');
      lines.push(`return { rgb: ${rgb}, vars: [${vars}] };`);
    } else {
      lines.push(`return ${rgb};`);
    }
    const body = new Function('F', 'x', 'y', 't', lines.join('\n'));
    return (x, y, t) => body(helpers, x, y, t);
  }

  // ---- GLSL: the same picture on the graphics card, fast enough to animate ----

  function glslNumber(value) {
    if (!isFinite(value)) return '(1.0 / 0.0)';
    const s = String(value);
    return /[.e]/.test(s) ? s : s + '.0';
  }

  function glslExpr(node) {
    if (node.kind === 'number') return glslNumber(node.value);
    if (node.kind === 'variable') return 'v_' + node.name;
    const [a, b, c] = node.args.map(glslExpr);
    switch (node.op) {
      case 'add': return `(${a} + ${b})`;
      case 'sub': return `(${a} - ${b})`;
      case 'mul': return `(${a} * ${b})`;
      case 'div': return `(${a} / ${b})`;
      case 'neg': return `(-${a})`;
      case 'fract': return `g_fract(${a})`;
      case 'step': return `g_step(${a}, ${b})`;
      case 'mix': return `g_mix(${a}, ${b}, ${c})`;
      default: return `${node.op}(${node.args.map(glslExpr).join(', ')})`;
    }
  }

  function toGLSL(program) {
    const lets = program.names
      .map((name, i) => `  float v_${name} = ${glslExpr(program.values[i])};`)
      .join('\n');
    const [r, g, b] = program.colours.map(glslExpr);
    return `#version 300 es
precision highp float;
uniform vec2 u_res;
uniform float u_t;
out vec4 outColor;
float g_fract(float a) { return a - floor(a); }
float g_step(float a, float b) { return b >= a ? 1.0 : 0.0; }
float g_mix(float a, float b, float c) { return a * (1.0 - c) + b * c; }
void main() {
  // the same coordinates as Renderer.getX and getY: y is -1 at the bottom, 1 at the top
  float v_x = (2.0 * gl_FragCoord.x - u_res.x) / u_res.y;
  float v_y = (2.0 * gl_FragCoord.y - u_res.y) / u_res.y;
  float v_t = u_t;
${lets}
  vec3 colour = vec3(${r}, ${g}, ${b});
  // like Renderer.toByte, "not a number" becomes 0 (a comparison with NaN is always false)
  if (!(colour.r >= 0.0)) colour.r = 0.0;
  if (!(colour.g >= 0.0)) colour.g = 0.0;
  if (!(colour.b >= 0.0)) colour.b = 0.0;
  outColor = vec4(clamp(colour, 0.0, 1.0), 1.0);
}`;
  }

  // Line and column (both from 1) of a position in the text.
  function lineColumn(source, pos) {
    const before = source.slice(0, pos).split('\n');
    return { line: before.length, column: before[before.length - 1].length + 1 };
  }

  // Changes a colour from 0..1 to 0..255, like Renderer.toByte
  function toByte(value) {
    if (Number.isNaN(value) || value < 0) return 0;
    if (value > 1) return 255;
    return Math.floor(value * 255 + 0.5);
  }

  return { FUNCTIONS, BUILT_IN, GlintError, tokenize, parse, toJS, toGLSL, lineColumn, toByte };
})();

if (typeof module !== 'undefined') module.exports = Glint;

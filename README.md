# Glint

A small shader language with an optimising compiler (Java) and a fuzzer that checks the optimiser (Python).
A Glint program is a formula that gives the colour of every pixel.

![Rings, a lit sphere on a checkerboard, and silk-like folds](results/gallery.png)

```
let r = sqrt(x*x + y*y);
rgb(sin(10*r - t), 0.2, 1 - r)
```

**Try it in your browser:** open `web/index.html`, or the live page once GitHub Pages is on (see below).
Write a formula on the right and the picture on the left updates as you type. Point at any spot to see every
number the formula worked out there.

![Glint Studio](results/studio.png)

**Question:** which textbook algebra simplifications can a shader compiler apply without changing the image,
and can random testing find the ones that are wrong?

## Run it

Needs Java 21, Python 3.10 or newer, and `pip install matplotlib` for the chart.

```
javac -d build src/*.java
java -cp build Main render examples/orb.glint orb.png 512 512 0.8
java -cp build Main show examples/rings.glint
python3 -m unittest discover tools
python3 tools/fuzz.py
python3 tools/bench.py
```

## Glint Studio (the web page)

`web/` holds a playground that runs entirely in the browser, with no install and no build step.
It reads Glint with the same rules as `Lexer` and `Parser`, then turns the formula into code for the graphics card,
so the pictures animate smoothly. The numbers in the "Behind the dot" panel come from a plain JavaScript version that
gives exactly the same pixels as the Java renderer.

- Live editor with colours, error markers and a list of functions to click in
- Play, pause and scrub through time; change speed and detail
- Hover or pin any spot to see every value, including when a value stops being a number
- Example gallery, save the picture as a PNG, and share a link that opens your formula

To publish it, go to the repository's **Settings → Pages** and set **Source** to **GitHub Actions**.
The workflow in `.github/workflows/pages.yml` then puts it online on every push.

## How it works

1. `Lexer` splits the text into tokens.
2. `Parser` turns the tokens into a tree.
3. `Compiler` turns the tree into a list of instructions and optimises it.
4. `Renderer` runs the instructions for every pixel.

`Interpreter` calculates the same image straight from the tree. It is slower but simpler, so it is used to
check the compiler: both must give exactly the same numbers.

## Result 1: many "obvious" simplifications are wrong

I tested each rule on 20,000 random programs. Each failing example is made as small as possible automatically.

| Rule | Programs with differences | Visible in the image | Smallest example |
|---|---|---|---|
| The five safe rules together | 0 | 0 | `none found` |
| `a + 0` becomes `a` | 27 | 4 | `((0 * x) + 0)` |
| `a * 0` becomes `0` | 415 | 244 | `(0 * x)` |
| `a - a` becomes `0` | 201 | 201 | `((0.1 / x) - (0.1 / x))` |
| `a / a` becomes `1` | 1315 | 1309 | `(x / x)` |
| `a / c` becomes `a * (1/c)` | 426 | 13 | `(x / 0.1)` |
| `sqrt(a * a)` becomes `abs(a)` | 0 | 0 | `none found` |

For example, `a * 0` is not always 0: if `a` is infinite the answer is NaN, and if `a` is negative it is `-0.0`.

**The last rule is also wrong, but the fuzzer missed it.** If `a = exp(x - 400)`, then `a * a` is too small
to store and becomes 0. The fuzzer almost never makes numbers that small. So finding no failure does not
prove that a rule is correct.

## Result 2: speed

![Milliseconds per frame for each version](results/bench.png)

Measured on a 2-core cloud machine; all numbers are in [results/bench.md](results/bench.md).
Moving work out of the pixel loop helped `orb` the most, because its floor and sky mostly depend on `y`.
The optimisations made little difference to `rings` and `silk`. Differences of 1 or 2 ms may just be noise.

## Limitations

- The interpreter and the compiled version share `Op.calculate`, so fuzzing cannot find a bug inside an operation itself.
- Frequencies depend on how the generator picks programs. They are not rates for real shaders.
- Three hand-written examples are too few for general performance claims.
- `StrictMath` is used for repeatable results. A faster `sin` would change the timings.
- The language has no loops or user-defined functions.


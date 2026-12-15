# Rebuilding Glint yourself

Work in a new folder. Read one stage, close the file, write it, then compare.
Do not move on until the check passes.

| Stage | Write | Check |
|---|---|---|
| 1 | `GlintError`, `Token`, `Lexer` | `1+x` gives number, symbol, name, end |
| 2 | `Op`, `Node`, `Program`, `Parser` | `2+3*4` has `+` at the root; `10-3-2` groups to the left |
| 3 | `Interpreter`, `Renderer.runInterpreter`, `render` in `Main` | You can draw a gradient. **You now have a working language** |
| 4 | `Instruction`, `Compiler` at level 0, `Renderer.runCompiled` | Same image as the interpreter |
| 5 | `allConstant`, then `MUL_ONE`, then `markNeeded` | `show` for `rgb(1+2, x*1, 0)` has no operations |
| 6 | `alreadyDone` (reusing calculations) | `rgb(sin(x), sin(x), sin(x))` has one `SIN` |
| 7 | `findRates` | `sin(y)` runs once per row |
| 8 | `compare`, then `fuzz.py` without `shrink` | `MUL_ZERO` fails and the safe rules do not |
| 9 | `shrink` | `MUL_ZERO` shrinks to something like `(0 * x)` |

## Explain these without notes

1. **Why does `product` call `unary`, and `sum` call `product`?** The deeper rule binds tighter, so that is what
   makes `*` happen before `+`.
2. **What is SSA (static single assignment) and why does it help?** Each register is written by only one instruction, so two instructions with the same
   operation and operands always hold the same value. Reuse becomes a hash map lookup.
3. **Why is dead code removed backwards?** An instruction comes after everything it uses. Going backwards, you
   already know whether a result is needed when you reach it.
4. **How does the compiler decide what to move out of the pixel loop? (called "hoisting")** Each value's rate is the highest rate among its operands.
5. **Why is `a * 0 -> 0` wrong?** If `a` is infinite or NaN the true answer is NaN. If `a` is negative it is `-0.0`.
6. **Why is `a * 1 -> a` right?** IEEE multiplication by 1 is exact for every value, including `-0.0` and infinity.
7. **What is the oracle in your fuzzer?** The interpreter. What can it not catch? Bugs in `Op.calculate`, which both share.
8. **Why did the fuzzer miss `sqrt(a*a)`?** It rarely makes values small enough for `a*a` to underflow.
9. **How does the sphere work?** On a unit sphere `z = sqrt(1 - x² - y²)`, and `(x, y, z)` is also the surface normal.
   Brightness is the dot product of that and the light direction.

## Make it yours

Pick one, so that part of the project is your own idea:

- **Easiest:** add `pow` or `tan`, and write your own example image.
- **Best for research:** improve the generator until it catches `SQRT_SQUARE`, and report how many programs it needs.
- **Best for PL:** add `fn` definitions that are inlined by the compiler.
- **Best for visuals:** add a `noise(x, y)` function.

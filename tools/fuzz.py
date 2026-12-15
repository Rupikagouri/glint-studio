"""Tests the optimiser with random programs.

Usage: python3 tools/fuzz.py 20000

Formulas are stored as lists. For example, x + sin(2) is ["+", "x", ["sin", 2]]
"""
import random
import sys

from glint import FOLDER, build, compare, start_compare, stop_compare

UNSAFE_RULES = ["ADD_ZERO", "MUL_ZERO", "SUB_SELF", "DIV_SELF", "DIV_TO_MUL", "SQRT_SQUARE"]

ONE_INPUT = ["neg", "sin", "cos", "exp", "sqrt", "abs", "floor", "fract"]
TWO_INPUTS = ["min", "max", "step"]
SYMBOLS = ["+", "-", "*", "/"]


def random_formula(depth):
    if depth == 0 or random.random() < 0.15:
        return random.choice(["x", "y", "t", 0, 1, 2, 0.5, 0.1])

    choice = random.random()
    if choice < 0.6:
        left = random_formula(depth - 1)
        right = random_formula(depth - 1)
        # Sometimes use the same formula twice, to test things like a - a
        if random.random() < 0.15:
            right = left
        return [random.choice(SYMBOLS), left, right]
    if choice < 0.8:
        return [random.choice(ONE_INPUT), random_formula(depth - 1)]
    if choice < 0.95:
        return [random.choice(TWO_INPUTS), random_formula(depth - 1), random_formula(depth - 1)]
    return ["mix", random_formula(depth - 1), random_formula(depth - 1), random_formula(depth - 1)]


def to_text(formula):
    if not isinstance(formula, list):
        return str(formula)
    name = formula[0]
    inputs = [to_text(part) for part in formula[1:]]
    if name in SYMBOLS:
        return "(" + inputs[0] + " " + name + " " + inputs[1] + ")"
    if name == "neg":
        return "(-" + inputs[0] + ")"
    return name + "(" + ", ".join(inputs) + ")"


def to_program(formula):
    """Uses the formula through a variable, so that let is tested too."""
    return "let a = " + to_text(formula) + "; rgb(a, a * 0.5, 1 - a)"


def simpler_versions(formula):
    """Returns copies of the formula that each have one part made simpler."""
    if not isinstance(formula, list):
        return []
    versions = [0, "x"]
    for part in formula[1:]:
        versions.append(part)
    for i in range(1, len(formula)):
        for smaller_part in simpler_versions(formula[i]):
            copy = list(formula)
            copy[i] = smaller_part
            versions.append(copy)
    # for something like a - a, both sides have to change together
    if len(formula) == 3 and formula[1] == formula[2]:
        for smaller_part in simpler_versions(formula[1]):
            versions.append([formula[0], smaller_part, smaller_part])
    return versions


def shrink(java, rules, formula):
    """Keeps making the formula simpler for as long as the bug still happens."""
    for version in simpler_versions(formula):
        # only accept shorter text, otherwise this could go on forever
        if len(to_text(version)) < len(to_text(formula)):
            different, visible = compare(java, rules, to_program(version))
            if different > 0:
                return shrink(java, rules, version)
    return formula


def fuzz(java, rules, count):
    """Returns (programs with differences, programs with visible differences, smallest example)."""
    random.seed(1)  # the same random programs every time
    different_programs = 0
    visible_programs = 0
    example = None
    for i in range(count):
        formula = random_formula(4)
        different, visible = compare(java, rules, to_program(formula))
        if different > 0:
            different_programs += 1
            if example is None:
                example = formula
        if visible > 0:
            visible_programs += 1

    if example is None:
        return different_programs, visible_programs, "none found"
    return different_programs, visible_programs, to_text(shrink(java, rules, example))


def main():
    count = 20000
    if len(sys.argv) > 1:
        count = int(sys.argv[1])

    build()
    java = start_compare()
    file = open(FOLDER / "results" / "fuzz.md", "w")
    file.write(str(count) + " random programs for each row\n\n")
    file.write("| Rule | Programs with differences | Programs with visible differences | Smallest example |\n")
    file.write("|---|---|---|---|\n")
    for rules in ["SAFE"] + UNSAFE_RULES:
        different, visible, example = fuzz(java, rules, count)
        print(rules, different, visible, example)
        file.write(f"| {rules} | {different} | {visible} | `{example}` |\n")
    file.close()
    stop_compare(java)


if __name__ == "__main__":
    main()

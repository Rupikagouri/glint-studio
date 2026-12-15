"""Measures how much each optimisation helps and draws a chart.

Usage: python3 tools/bench.py
"""
import matplotlib.pyplot as plt

from glint import FOLDER, build, run

EXAMPLES = ["orb", "rings", "silk"]
LEVELS = [-1, 0, 1, 2, 3]
LABELS = ["Interpreter", "Compiled", "+ simplify", "+ reuse", "+ move out of loop"]
SIZE = 256
FRAMES = 15


def measure(example, level):
    """Runs the test 3 times and returns (operations per pixel, middle time)."""
    times = []
    for i in range(3):
        output = run("time", "examples/" + example + ".glint", level, SIZE, FRAMES).split()
        operations = int(output[0])
        times.append(float(output[1]))
    times.sort()
    return operations, times[1]


def main():
    build()
    file = open(FOLDER / "results" / "bench.md", "w")
    file.write("| Example | Version | Operations per pixel | Milliseconds per frame |\n|---|---|---|---|\n")
    figure, charts = plt.subplots(1, 3, figsize=(12, 3.4), sharex=True, sharey=True)

    for chart, example in zip(charts, EXAMPLES):
        times = []
        for level, label in zip(LEVELS, LABELS):
            operations, time = measure(example, level)
            times.append(time)
            if level == -1:
                operations = "-"
            print(example, label, operations, round(time, 1))
            file.write(f"| {example} | {label} | {operations} | {time:.1f} |\n")
        bars = chart.barh(LABELS, times, height=0.55, color="#257de0")
        chart.bar_label(bars, fmt="%.0f", padding=4)
        chart.set_title(example)
        chart.set_xlabel("ms per frame")
        chart.margins(x=0.15)
        chart.spines[["top", "right"]].set_visible(False)

    file.close()
    charts[0].invert_yaxis()
    figure.suptitle("Time to draw one 256x256 frame (lower is better)")
    figure.tight_layout()
    figure.savefig(FOLDER / "results" / "bench.png", dpi=150)


if __name__ == "__main__":
    main()

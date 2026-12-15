"""Functions for running the Java program from Python."""
import subprocess
from pathlib import Path

FOLDER = Path(__file__).resolve().parent.parent


def build():
    files = [str(file) for file in (FOLDER / "src").glob("*.java")]
    subprocess.run(["javac", "-d", str(FOLDER / "build")] + files, check=True, stderr=subprocess.DEVNULL)


def run(*args):
    """Runs one command and returns what it printed."""
    command = ["java", "-cp", "build", "Main"] + [str(arg) for arg in args]
    result = subprocess.run(command, cwd=FOLDER, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    return result.stdout


def start_compare():
    """Starts Java once and keeps it open, because starting it for every test is slow."""
    return subprocess.Popen(["java", "-cp", "build", "Main", "compare"], cwd=FOLDER, text=True,
                            stdin=subprocess.PIPE, stdout=subprocess.PIPE)


def compare(java, rules, program):
    """Returns (how many numbers are different, how many of those are visible)."""
    java.stdin.write(rules + "\t" + program + "\n")
    java.stdin.flush()
    answer = java.stdout.readline().split()
    if len(answer) != 2:
        raise RuntimeError("Java crashed on: " + program)
    return int(answer[0]), int(answer[1])


def stop_compare(java):
    java.stdin.close()
    java.wait()
    java.stdout.close()

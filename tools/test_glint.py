"""Usage: python3 -m unittest discover tools"""
import unittest

import fuzz
from glint import FOLDER, build, compare, run, start_compare, stop_compare


def show(program):
    """Compiles a program and returns the printed instructions."""
    file = FOLDER / "build" / "test.glint"
    file.write_text(program)
    return run("show", file)


class TestGlint(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        build()
        cls.java = start_compare()

    @classmethod
    def tearDownClass(cls):
        stop_compare(cls.java)

    def check_answer(self, formula, answer):
        # A formula without variables should be compiled to a single constant.
        output = show("rgb(" + formula + ", 0, 0)")
        self.assertIn("= constant " + str(answer) + " ", output)
        self.assertNotIn("MUL", output)

    def test_order_of_operations(self):
        self.check_answer("2 + 3 * 4", 14.0)
        self.check_answer("10 - 3 - 2", 5.0)
        self.check_answer("-(2 + 3) * 4", -20.0)
        self.check_answer("16 / 4 / 2", 2.0)

    def test_functions(self):
        self.check_answer("mix(10, 20, 0.5)", 15.0)
        self.check_answer("fract(-0.25)", 0.75)
        self.check_answer("step(0.5, 0.6)", 1.0)

    def test_error_message(self):
        output = show("let a = 1;\nrgb(a, b, 0)")
        self.assertEqual(output, "error on line 2: unknown variable b\nrgb(a, b, 0)\n       ^\n")

    def test_bad_programs(self):
        bad_programs = ["", "let", "rgb(1, 2)", "rgb(1, 2, 3) 4", "rgb(sin(1, 2), 0, 0)", "let a = a; rgb(a, 0, 0)",
                        "let x = 1; rgb(x, 0, 0)", "rgb(1.2.3, 0, 0)", "rgb(1 $ 2, 0, 0)", "rgb(add(1, 2), 0, 0)"]
        for program in bad_programs:
            self.assertIn("error on line 1", show(program), program)

    def test_repeated_work_is_reused(self):
        output = show("rgb(sin(x), sin(x), sin(x))")
        self.assertEqual(output.count("SIN"), 1)

    def test_work_is_moved_out_of_the_pixel_loop(self):
        self.assertIn("SIN r1   (once per row)", show("rgb(sin(y), 0, 0)"))
        self.assertIn("SIN r2   (once per frame)", show("rgb(sin(t), 0, 0)"))

    def test_examples(self):
        for file in (FOLDER / "examples").glob("*.glint"):
            program = ""
            for line in file.read_text().splitlines():
                program += line.split("#")[0] + " "
            self.assertEqual(compare(self.java, "SAFE", program), (0, 0))

    def test_safe_rules(self):
        different, visible, example = fuzz.fuzz(self.java, "SAFE", 1000)
        self.assertEqual(different, 0, example)

    def test_fuzzer_finds_a_bad_rule(self):
        different, visible, example = fuzz.fuzz(self.java, "MUL_ZERO", 1000)
        self.assertGreater(different, 0)

    def test_rule_that_the_fuzzer_misses(self):
        program = "rgb(sqrt(exp(x - 400) * exp(x - 400)), 0, 0)"
        different, visible = compare(self.java, "SQRT_SQUARE", program)
        self.assertGreater(different, 0)


if __name__ == "__main__":
    unittest.main()

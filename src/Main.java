import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.Scanner;
import java.util.Set;
import javax.imageio.ImageIO;

class Main {
    public static void main(String[] args) throws IOException {
        if (args.length == 1 && args[0].equals("compare")) {
            compareAll();
        } else if (args.length == 6 && args[0].equals("render")) {
            int width = Integer.parseInt(args[3]);
            int height = Integer.parseInt(args[4]);
            double t = Double.parseDouble(args[5]);
            render(load(args[1]), args[2], width, height, t);
        } else if (args.length == 2 && args[0].equals("show")) {
            show(load(args[1]));
        } else if (args.length == 5 && args[0].equals("time")) {
            int level = Integer.parseInt(args[2]);
            int size = Integer.parseInt(args[3]);
            int frames = Integer.parseInt(args[4]);
            time(load(args[1]), level, size, frames);
        } else {
            System.out.println("render FILE OUTPUT.png WIDTH HEIGHT TIME   draw a program");
            System.out.println("show FILE                                  print the compiled instructions");
            System.out.println("time FILE LEVEL SIZE FRAMES                measure speed (level -1 = interpreter)");
            System.out.println("compare                                    used by fuzz.py");
        }
    }

    static Program load(String file) throws IOException {
        String source = Files.readString(Path.of(file));
        try {
            return new Parser(source).parse();
        } catch (GlintError e) {
            System.out.println(e.show(source));
            System.exit(1);
            return null;
        }
    }

    static void render(Program program, String file, int width, int height, double t) throws IOException {
        Compiler compiled = new Compiler(program, 3, Compiler.SAFE_RULES);
        double[] image = Renderer.runCompiled(compiled, width, height, t);

        BufferedImage picture = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        int next = 0;
        for (int row = 0; row < height; row++) {
            for (int column = 0; column < width; column++) {
                int red = Renderer.toByte(image[next]);
                int green = Renderer.toByte(image[next + 1]);
                int blue = Renderer.toByte(image[next + 2]);
                picture.setRGB(column, row, new Color(red, green, blue).getRGB());
                next += 3;
            }
        }
        ImageIO.write(picture, "png", new File(file));
    }

    static void show(Program program) {
        Compiler compiled = new Compiler(program, 3, Compiler.SAFE_RULES);
        String[] rateNames = {"frame", "row", "pixel"};
        for (Instruction instruction : compiled.code) {
            if (instruction.needed) {
                String rate = rateNames[instruction.rate];
                System.out.println("r" + instruction.register + " = " + instruction + "   (once per " + rate + ")");
            }
        }
        System.out.println("output: " + Arrays.toString(compiled.outputs));
    }

    // Prints the number of operations per pixel and the middle (median) time in milliseconds.
    static void time(Program program, int level, int size, int frames) {
        Compiler compiled = new Compiler(program, Math.max(level, 0), Compiler.SAFE_RULES);
        double[] times = new double[frames];
        // Java gets faster while it runs, so the first half is only a warm up.
        for (int i = 0; i < 2 * frames; i++) {
            long start = System.nanoTime();
            if (level == -1) {
                Renderer.runInterpreter(program, size, size, 1);
            } else {
                Renderer.runCompiled(compiled, size, size, 1);
            }
            long end = System.nanoTime();
            if (i >= frames) {
                times[i - frames] = (end - start) / 1000000.0;
            }
        }
        Arrays.sort(times);
        System.out.println(compiled.operationsFor(Instruction.PIXEL).size() + " " + times[frames / 2]);
    }

    // Each input line has rule names, then a tab, then a program. For example: MUL_ONE,DIV_ONE <tab> rgb(x, y, 0)
    static void compareAll() {
        Scanner scanner = new Scanner(System.in);
        while (scanner.hasNextLine()) {
            String[] parts = scanner.nextLine().split("\t");
            Set<String> rules = Set.of(parts[0].split(","));
            if (parts[0].equals("SAFE")) {
                rules = Compiler.SAFE_RULES;
            }
            compare(new Parser(parts[1]).parse(), rules);
        }
    }

    // Prints how many numbers are different, and how many of those you could see in the image.
    static void compare(Program program, Set<String> rules) {
        int size = 9; // an odd size, so that x = 0 and y = 0 are tested
        int different = 0;
        int visible = 0;
        double[] times = {0, 0.7};
        for (double t : times) {
            double[] expected = Renderer.runInterpreter(program, size, size, t);
            for (int level = 0; level <= 3; level++) {
                Compiler compiled = new Compiler(program, level, rules);
                double[] actual = Renderer.runCompiled(compiled, size, size, t);
                for (int i = 0; i < expected.length; i++) {
                    if (Double.compare(expected[i], actual[i]) != 0) {
                        different++;
                    }
                    if (Renderer.toByte(expected[i]) != Renderer.toByte(actual[i])) {
                        visible++;
                    }
                }
            }
        }
        System.out.println(different + " " + visible);
    }
}

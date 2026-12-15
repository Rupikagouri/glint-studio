// Step 4: calculate the colour of every pixel.
// The result has 3 numbers (red, green, blue) for each pixel, starting at the top left.
class Renderer {
    // y goes from about -1 at the bottom to 1 at the top. x = 0 is the middle.
    static double getX(int column, int width, int height) {
        return (2.0 * column + 1 - width) / height;
    }

    static double getY(int row, int height) {
        return (height - 1 - 2.0 * row) / height;
    }

    static double[] runInterpreter(Program program, int width, int height, double t) {
        double[] image = new double[width * height * 3];
        int next = 0;
        for (int row = 0; row < height; row++) {
            for (int column = 0; column < width; column++) {
                double x = getX(column, width, height);
                double y = getY(row, height);
                double[] rgb = Interpreter.run(program, x, y, t);
                image[next] = rgb[0];
                image[next + 1] = rgb[1];
                image[next + 2] = rgb[2];
                next += 3;
            }
        }
        return image;
    }

    static double[] runCompiled(Compiler compiled, int width, int height, double t) {
        double[] registers = new double[compiled.code.size()];
        for (Instruction instruction : compiled.code) {
            if (instruction.type.equals("constant")) {
                registers[instruction.register] = instruction.value;
            }
        }
        int xRegister = compiled.variables.get("x");
        int yRegister = compiled.variables.get("y");
        int tRegister = compiled.variables.get("t");

        Instruction[] frameCode = compiled.operationsFor(Instruction.FRAME).toArray(new Instruction[0]);
        Instruction[] rowCode = compiled.operationsFor(Instruction.ROW).toArray(new Instruction[0]);
        Instruction[] pixelCode = compiled.operationsFor(Instruction.PIXEL).toArray(new Instruction[0]);

        double[] image = new double[width * height * 3];
        int next = 0;
        registers[tRegister] = t;
        runAll(frameCode, registers);
        for (int row = 0; row < height; row++) {
            registers[yRegister] = getY(row, height);
            runAll(rowCode, registers);
            for (int column = 0; column < width; column++) {
                registers[xRegister] = getX(column, width, height);
                runAll(pixelCode, registers);
                image[next] = registers[compiled.outputs[0]];
                image[next + 1] = registers[compiled.outputs[1]];
                image[next + 2] = registers[compiled.outputs[2]];
                next += 3;
            }
        }
        return image;
    }

    static void runAll(Instruction[] instructions, double[] registers) {
        for (Instruction instruction : instructions) {
            int[] args = instruction.args;
            double a = registers[args[0]];
            double b = 0;
            double c = 0;
            if (args.length > 1) b = registers[args[1]];
            if (args.length > 2) c = registers[args[2]];
            registers[instruction.register] = Op.calculate(instruction.op, a, b, c);
        }
    }

    // Changes a colour from 0..1 to 0..255
    static int toByte(double value) {
        if (Double.isNaN(value) || value < 0) return 0;
        if (value > 1) return 255;
        return (int) (value * 255 + 0.5);
    }
}

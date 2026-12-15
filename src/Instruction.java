// One step of the compiled program. Instruction number i stores its answer in register i.
class Instruction {
    // how often the answer changes
    static final int FRAME = 0;
    static final int ROW = 1;
    static final int PIXEL = 2;

    String type; // "constant", "input" or "operation"
    double value;            // only for constants
    String name;             // only for inputs: x, y or t
    Op op;                   // only for operations
    int[] args = new int[0]; // only for operations: the registers to read

    int register;
    int rate = PIXEL;
    boolean needed = false;

    // Two instructions with the same text always give the same answer.
    public String toString() {
        if (type.equals("constant")) {
            return "constant " + value;
        }
        if (type.equals("input")) {
            return "input " + name;
        }
        String text = op.toString();
        for (int arg : args) {
            text += " r" + arg;
        }
        return text;
    }
}

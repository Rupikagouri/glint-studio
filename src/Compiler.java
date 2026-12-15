import java.util.ArrayList;
import java.util.HashMap;
import java.util.Set;

// Step 3: turn the tree into a list of instructions and optimise it.
//
// Level 0: no optimisation
// Level 1: also calculate constants early, use the simplifying rules, remove unused instructions
// Level 2: also reuse repeated calculations
// Level 3: also move work out of the pixel loop
class Compiler {
    static final Set<String> SAFE_RULES = Set.of("MUL_ONE", "DIV_ONE", "SUB_ZERO", "NEG_NEG", "COMMUTE");

    int level;
    Set<String> rules;
    ArrayList<Instruction> code = new ArrayList<>();
    int[] outputs = new int[3]; // the registers that hold red, green and blue

    HashMap<String, Integer> variables = new HashMap<>(); // variable name -> register
    HashMap<String, Integer> alreadyDone = new HashMap<>(); // instruction text -> register

    Compiler(Program program, int level, Set<String> rules) {
        this.level = level;
        this.rules = rules;

        addInput("x");
        addInput("y");
        addInput("t");
        for (int i = 0; i < program.names.size(); i++) {
            int register = compile(program.values.get(i));
            variables.put(program.names.get(i), register);
        }
        for (int i = 0; i < 3; i++) {
            outputs[i] = compile(program.colours[i]);
        }

        markNeeded();
        if (level >= 3) {
            findRates();
        }
    }

    // Returns the register that will hold the answer.
    int compile(Node node) {
        if (node.type.equals("number")) {
            return addConstant(node.value);
        }
        if (node.type.equals("variable")) {
            return variables.get(node.name);
        }

        int[] args = new int[node.children.size()];
        for (int i = 0; i < args.length; i++) {
            args[i] = compile(node.children.get(i));
        }
        if (level == 0) {
            return addOperation(node.op, args);
        }

        if (allConstant(args)) {
            return addConstant(calculateNow(node.op, args));
        }
        int simpler = simplify(node.op, args);
        if (simpler != -1) {
            return simpler;
        }
        // Put a*b and b*a in the same order, so that level 2 sees they are the same.
        boolean canSwap = node.op == Op.ADD || node.op == Op.MUL;
        if (rules.contains("COMMUTE") && canSwap && args[0] > args[1]) {
            int temp = args[0];
            args[0] = args[1];
            args[1] = temp;
        }
        return addOperation(node.op, args);
    }

    // ---- optimisations ----

    boolean allConstant(int[] args) {
        for (int arg : args) {
            if (!code.get(arg).type.equals("constant")) {
                return false;
            }
        }
        return true;
    }

    double calculateNow(Op op, int[] args) {
        double[] inputs = new double[3];
        for (int i = 0; i < args.length; i++) {
            inputs[i] = code.get(args[i]).value;
        }
        return Op.calculate(op, inputs[0], inputs[1], inputs[2]);
    }

    // Returns the register of something simpler, or -1 if no rule fits.
    // Only SAFE_RULES are normally on. The others are wrong for some numbers,
    // and they are here so that the fuzzer can show it.
    int simplify(Op op, int[] args) {
        int a = args[0];
        int b = args.length > 1 ? args[1] : -1;

        // safe rules
        if (op == Op.MUL && rules.contains("MUL_ONE")) {
            if (isConstant(b, 1)) return a;
            if (isConstant(a, 1)) return b;
        }
        if (op == Op.DIV && rules.contains("DIV_ONE") && isConstant(b, 1)) {
            return a;
        }
        if (op == Op.SUB && rules.contains("SUB_ZERO") && isConstant(b, 0)) {
            return a;
        }
        if (op == Op.NEG && rules.contains("NEG_NEG") && code.get(a).op == Op.NEG) {
            return code.get(a).args[0];
        }

        // unsafe rules
        if (op == Op.ADD && rules.contains("ADD_ZERO")) {
            if (isConstant(b, 0)) return a;
            if (isConstant(a, 0)) return b;
        }
        if (op == Op.MUL && rules.contains("MUL_ZERO")) {
            if (isConstant(a, 0) || isConstant(b, 0)) return addConstant(0);
        }
        if (op == Op.SUB && rules.contains("SUB_SELF") && a == b) {
            return addConstant(0);
        }
        if (op == Op.DIV && rules.contains("DIV_SELF") && a == b) {
            return addConstant(1);
        }
        if (op == Op.DIV && rules.contains("DIV_TO_MUL") && code.get(b).type.equals("constant")) {
            int inverse = addConstant(1 / code.get(b).value);
            return addOperation(Op.MUL, new int[] {a, inverse});
        }
        if (op == Op.SQRT && rules.contains("SQRT_SQUARE")) {
            Instruction inside = code.get(a);
            if (inside.op == Op.MUL && inside.args[0] == inside.args[1]) {
                return addOperation(Op.ABS, new int[] {inside.args[0]});
            }
        }
        return -1;
    }

    // Double.compare is used because it knows that 0.0 and -0.0 are different.
    boolean isConstant(int register, double value) {
        Instruction instruction = code.get(register);
        return instruction.type.equals("constant") && Double.compare(instruction.value, value) == 0;
    }

    // Go backwards from the outputs and mark everything they depend on.
    void markNeeded() {
        for (int output : outputs) {
            code.get(output).needed = true;
        }
        for (int i = code.size() - 1; i >= 0; i--) {
            Instruction instruction = code.get(i);
            if (level == 0) {
                instruction.needed = true;
            }
            if (instruction.needed) {
                for (int arg : instruction.args) {
                    code.get(arg).needed = true;
                }
            }
        }
    }

    // sin(y) only changes once per row, so it does not have to be in the pixel loop.
    void findRates() {
        for (Instruction instruction : code) {
            instruction.rate = Instruction.FRAME;
            if (instruction.type.equals("input")) {
                if (instruction.name.equals("x")) instruction.rate = Instruction.PIXEL;
                if (instruction.name.equals("y")) instruction.rate = Instruction.ROW;
            }
            // an answer changes as often as its fastest changing input
            for (int arg : instruction.args) {
                instruction.rate = Math.max(instruction.rate, code.get(arg).rate);
            }
        }
    }

    // ---- adding instructions ----

    void addInput(String name) {
        Instruction instruction = new Instruction();
        instruction.type = "input";
        instruction.name = name;
        variables.put(name, add(instruction));
    }

    int addConstant(double value) {
        Instruction instruction = new Instruction();
        instruction.type = "constant";
        instruction.value = value;
        return add(instruction);
    }

    int addOperation(Op op, int[] args) {
        Instruction instruction = new Instruction();
        instruction.type = "operation";
        instruction.op = op;
        instruction.args = args;
        return add(instruction);
    }

    int add(Instruction instruction) {
        String text = instruction.toString();
        if (level >= 2 && alreadyDone.containsKey(text)) {
            return alreadyDone.get(text);
        }
        instruction.register = code.size();
        code.add(instruction);
        alreadyDone.put(text, instruction.register);
        return instruction.register;
    }

    // The needed operations that have to run once per frame, row or pixel.
    ArrayList<Instruction> operationsFor(int rate) {
        ArrayList<Instruction> result = new ArrayList<>();
        for (Instruction instruction : code) {
            if (instruction.type.equals("operation") && instruction.needed && instruction.rate == rate) {
                result.add(instruction);
            }
        }
        return result;
    }
}

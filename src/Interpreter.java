import java.util.HashMap;

// Calculates one pixel by walking through the tree.
// It is slow but simple, so it is used to check that the compiler is correct.
class Interpreter {
    static double[] run(Program program, double x, double y, double t) {
        HashMap<String, Double> variables = new HashMap<>();
        variables.put("x", x);
        variables.put("y", y);
        variables.put("t", t);

        for (int i = 0; i < program.names.size(); i++) {
            double value = evaluate(program.values.get(i), variables);
            variables.put(program.names.get(i), value);
        }

        double[] rgb = new double[3];
        for (int i = 0; i < 3; i++) {
            rgb[i] = evaluate(program.colours[i], variables);
        }
        return rgb;
    }

    static double evaluate(Node node, HashMap<String, Double> variables) {
        if (node.type.equals("number")) {
            return node.value;
        }
        if (node.type.equals("variable")) {
            return variables.get(node.name);
        }
        double[] inputs = new double[3];
        for (int i = 0; i < node.children.size(); i++) {
            inputs[i] = evaluate(node.children.get(i), variables);
        }
        return Op.calculate(node.op, inputs[0], inputs[1], inputs[2]);
    }
}

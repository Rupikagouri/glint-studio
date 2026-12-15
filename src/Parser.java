import java.util.ArrayList;

// Step 2: turn the tokens into a tree.
//
// There is one method for each level of precedence:
//   sum     handles  + -
//   product handles  * /
//   unary   handles  a minus sign in front
//   atom    handles  numbers, variables, function calls and brackets
class Parser {
    ArrayList<Token> tokens;
    int current = 0;
    ArrayList<String> variables = new ArrayList<>();

    Parser(String source) {
        tokens = Lexer.split(source);
        variables.add("x");
        variables.add("y");
        variables.add("t");
    }

    Program parse() {
        Program program = new Program();
        while (nextIs("let")) {
            current++;
            Token name = tokens.get(current);
            if (!name.type.equals("name")) {
                throw new GlintError("expected a variable name", name.pos);
            }
            if (variables.contains(name.text)) {
                throw new GlintError(name.text + " already exists", name.pos);
            }
            current++;
            expect("=");
            program.names.add(name.text);
            program.values.add(sum());
            expect(";");
            variables.add(name.text);
        }

        expect("rgb");
        expect("(");
        program.colours[0] = sum();
        expect(",");
        program.colours[1] = sum();
        expect(",");
        program.colours[2] = sum();
        expect(")");

        Token last = tokens.get(current);
        if (!last.type.equals("end")) {
            throw new GlintError("nothing should come after rgb(...)", last.pos);
        }
        return program;
    }

    Node sum() {
        Node left = product();
        while (nextIs("+") || nextIs("-")) {
            Op op = nextIs("+") ? Op.ADD : Op.SUB;
            current++;
            left = Node.operation(op, left, product());
        }
        return left;
    }

    Node product() {
        Node left = unary();
        while (nextIs("*") || nextIs("/")) {
            Op op = nextIs("*") ? Op.MUL : Op.DIV;
            current++;
            left = Node.operation(op, left, unary());
        }
        return left;
    }

    Node unary() {
        if (nextIs("-")) {
            current++;
            Node node = Node.operation(Op.NEG);
            node.children.add(unary());
            return node;
        }
        return atom();
    }

    Node atom() {
        Token token = tokens.get(current);

        if (token.type.equals("number")) {
            current++;
            try {
                return Node.number(Double.parseDouble(token.text));
            } catch (NumberFormatException e) {
                throw new GlintError(token.text + " is not a number", token.pos);
            }
        }

        if (nextIs("(")) {
            current++;
            Node inside = sum();
            expect(")");
            return inside;
        }

        if (token.type.equals("name")) {
            current++;
            if (nextIs("(")) {
                return functionCall(token);
            }
            if (!variables.contains(token.text)) {
                throw new GlintError("unknown variable " + token.text, token.pos);
            }
            return Node.variable(token.text);
        }

        throw new GlintError("expected a value but found " + token.text, token.pos);
    }

    Node functionCall(Token name) {
        Node node = Node.operation(findFunction(name));
        expect("(");
        node.children.add(sum());
        while (nextIs(",")) {
            current++;
            node.children.add(sum());
        }
        expect(")");

        if (node.children.size() != node.op.inputs()) {
            throw new GlintError(name.text + " needs " + node.op.inputs() + " input(s)", name.pos);
        }
        return node;
    }

    Op findFunction(Token name) {
        String[] functions = {"sin", "cos", "exp", "sqrt", "abs", "floor", "fract", "min", "max", "step", "mix"};
        for (String function : functions) {
            if (function.equals(name.text)) {
                return Op.valueOf(function.toUpperCase());
            }
        }
        throw new GlintError("unknown function " + name.text, name.pos);
    }

    boolean nextIs(String text) {
        return tokens.get(current).text.equals(text);
    }

    void expect(String text) {
        if (!nextIs(text)) {
            Token token = tokens.get(current);
            throw new GlintError("expected " + text + " but found " + token.text, token.pos);
        }
        current++;
    }
}

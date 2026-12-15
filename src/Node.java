import java.util.ArrayList;

// One node of the syntax tree. It is a number, a variable or an operation.
class Node {
    String type; // "number", "variable" or "operation"
    double value;                              // only for numbers
    String name;                               // only for variables
    Op op;                                     // only for operations
    ArrayList<Node> children = new ArrayList<>(); // only for operations

    static Node number(double value) {
        Node node = new Node();
        node.type = "number";
        node.value = value;
        return node;
    }

    static Node variable(String name) {
        Node node = new Node();
        node.type = "variable";
        node.name = name;
        return node;
    }

    static Node operation(Op op) {
        Node node = new Node();
        node.type = "operation";
        node.op = op;
        return node;
    }

    static Node operation(Op op, Node left, Node right) {
        Node node = operation(op);
        node.children.add(left);
        node.children.add(right);
        return node;
    }
}

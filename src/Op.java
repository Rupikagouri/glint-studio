// All the operations in the language.
enum Op {
    ADD, SUB, MUL, DIV, NEG,
    SIN, COS, EXP, SQRT, ABS, FLOOR, FRACT, MIN, MAX, STEP, MIX;

    // How many inputs the operation needs.
    int inputs() {
        switch (this) {
            case MIX:
                return 3;
            case ADD: case SUB: case MUL: case DIV: case MIN: case MAX: case STEP:
                return 2;
            default:
                return 1;
        }
    }

    // Operations with fewer than 3 inputs ignore the extra ones.
    // StrictMath is slower than Math but always gives exactly the same answer.
    static double calculate(Op op, double a, double b, double c) {
        switch (op) {
            case ADD:   return a + b;
            case SUB:   return a - b;
            case MUL:   return a * b;
            case DIV:   return a / b;
            case NEG:   return -a;
            case SIN:   return StrictMath.sin(a);
            case COS:   return StrictMath.cos(a);
            case EXP:   return StrictMath.exp(a);
            case SQRT:  return Math.sqrt(a);
            case ABS:   return Math.abs(a);
            case FLOOR: return Math.floor(a);
            case FRACT: return a - Math.floor(a);
            case MIN:   return Math.min(a, b);
            case MAX:   return Math.max(a, b);
            case STEP:  return b >= a ? 1 : 0;
            case MIX:   return a * (1 - c) + b * c;
            default:    throw new IllegalArgumentException("unknown operation " + op);
        }
    }
}

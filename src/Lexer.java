import java.util.ArrayList;

// Step 1: split the source text into tokens.
class Lexer {
    static ArrayList<Token> split(String source) {
        ArrayList<Token> tokens = new ArrayList<>();
        int i = 0;
        while (i < source.length()) {
            char c = source.charAt(i);
            int start = i;

            if (c == ' ' || c == '\n' || c == '\t' || c == '\r') {
                i++;
            } else if (c == '#') {
                // a comment goes on until the end of the line
                while (i < source.length() && source.charAt(i) != '\n') {
                    i++;
                }
            } else if (isDigit(c)) {
                while (i < source.length() && isDigit(source.charAt(i))) {
                    i++;
                }
                tokens.add(new Token("number", source.substring(start, i), start));
            } else if (isLetter(c)) {
                while (i < source.length() && isLetter(source.charAt(i))) {
                    i++;
                }
                tokens.add(new Token("name", source.substring(start, i), start));
            } else if ("+-*/(),;=".contains("" + c)) {
                i++;
                tokens.add(new Token("symbol", "" + c, start));
            } else {
                throw new GlintError("unexpected character " + c, start);
            }
        }
        tokens.add(new Token("end", "end of program", source.length()));
        return tokens;
    }

    static boolean isDigit(char c) {
        return (c >= '0' && c <= '9') || c == '.';
    }

    static boolean isLetter(char c) {
        return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
    }
}

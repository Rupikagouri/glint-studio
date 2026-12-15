// An error in the user's program. pos is the index of the character where it went wrong.
class GlintError extends RuntimeException {
    int pos;

    GlintError(String message, int pos) {
        super(message);
        this.pos = pos;
    }

    // Shows the line with the mistake and a ^ under it.
    String show(String source) {
        int lineNumber = 1;
        int lineStart = 0;
        for (int i = 0; i < pos; i++) {
            if (source.charAt(i) == '\n') {
                lineNumber++;
                lineStart = i + 1;
            }
        }
        String line = source.substring(lineStart).split("\n", 2)[0];
        String spaces = " ".repeat(pos - lineStart);
        return "error on line " + lineNumber + ": " + getMessage() + "\n" + line + "\n" + spaces + "^";
    }
}

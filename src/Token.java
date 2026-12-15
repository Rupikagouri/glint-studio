// One "word" of the program, such as 3.5 or sin or +
class Token {
    String type; // "number", "name", "symbol" or "end"
    String text;
    int pos;

    Token(String type, String text, int pos) {
        this.type = type;
        this.text = text;
        this.pos = pos;
    }
}

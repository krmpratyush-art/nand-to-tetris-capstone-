// Kumar Pratyush | Roll No: 2501630008 | K = 8
// K mod 4 = 0 -> width 16 pixels (one screen word)
// Starting row = 8; height = 20 rows; start address = 16384 + 32*8 = 16640
// K mod 3 = 2 -> warn when a label is declared more than once.

(START)
    @KBD
    D=M
    @CLEAR
    D;JEQ
    @FILL
    0;JMP

(FILL)
    @16640
    D=A
    @SCREENPTR
    M=D
    @20
    D=A
    @COUNT
    M=D
    @DRAWLOOP
    0;JMP

(CLEAR)
    @16640
    D=A
    @SCREENPTR
    M=D
    @20
    D=A
    @COUNT
    M=D
    @CLEARLOOP
    0;JMP

(DRAWLOOP)
    @COUNT
    D=M
    @START
    D;JEQ
    @SCREENPTR
    A=M
    M=-1
    @32
    D=A
    @SCREENPTR
    M=D+M
    @COUNT
    M=M-1
    @DRAWLOOP
    0;JMP

(CLEARLOOP)
    @COUNT
    D=M
    @START
    D;JEQ
    @SCREENPTR
    A=M
    M=0
    @32
    D=A
    @SCREENPTR
    M=D+M
    @COUNT
    M=M-1
    @CLEARLOOP
    0;JMP

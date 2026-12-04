export const STUDENT_INFO = {
  name: 'Kumar Pratyush',
  rollNo: '2501630008',
  course: 'ETCCNT301 • Nand to Tetris - I',
  school: 'School of Engineering & Technology',
  university: 'K.R. Mangalam University',
  k: 8,
};

export const HDL_FILES = {
  'CPU.hdl': `CHIP CPU {
    IN  inM[16],
        instruction[16],
        reset;

    OUT outM[16],
        writeM,
        addressM[15],
        pc[15];

    PARTS:
    Not(in=instruction[15], out=isA);
    And(a=instruction[15], b=instruction[5], out=cLoadA);
    Or(a=isA, b=cLoadA, out=loadA);
    Mux16(a=instruction, b=aluOut, sel=instruction[15], out=aIn);
    ARegister(in=aIn, load=loadA, out=aOut, out[0..14]=addressM);

    And(a=instruction[15], b=instruction[12], out=selM);
    Mux16(a=aOut, b=inM, sel=selM, out=aluY);

    And(a=instruction[15], b=instruction[4], out=loadD);
    DRegister(in=aluOut, load=loadD, out=dOut);

    ALU(x=dOut, y=aluY, zx=instruction[11], nx=instruction[10], zy=instruction[9], ny=instruction[8], f=instruction[7], no=instruction[6], out=aluOut, out=outM, zr=zr, ng=ng);

    And(a=instruction[15], b=instruction[3], out=writeM);

    Not(in=zr, out=notZr);
    Not(in=ng, out=notNg);
    And(a=notZr, b=notNg, out=pos);

    And(a=instruction[2], b=ng, out=jlt);
    And(a=instruction[1], b=zr, out=jeq);
    And(a=instruction[0], b=pos, out=jgt);

    Or(a=jlt, b=jeq, out=jle);
    Or(a=jle, b=jgt, out=jmpCond);
    And(a=instruction[15], b=jmpCond, out=pcLoad);

    PC(in=aOut, load=pcLoad, inc=true, reset=reset, out[0..14]=pc);
}`,
  'Memory.hdl': `CHIP Memory {
    IN in[16], load, address[15];
    OUT out[16];

    PARTS:
    DMux4Way(in=load, sel=address[13..14], a=loadRam1, b=loadRam2, c=loadScreen, d=loadKbd);
    Or(a=loadRam1, b=loadRam2, out=loadRam);
    RAM16K(in=in, load=loadRam, address=address[0..13], out=outRam);
    Screen(in=in, load=loadScreen, address=address[0..12], out=outScreen);
    Keyboard(out=outKbd);
    Mux4Way16(a=outRam, b=outRam, c=outScreen, d=outKbd, sel=address[13..14], out=out);
}`,
  'Computer.hdl': `CHIP Computer {
    IN reset;

    PARTS:
    ROM32K(address=pc, out=instruction);
    CPU(inM=memOut, instruction=instruction, reset=reset, outM=outM, writeM=writeM, addressM=addressM, pc=pc);
    Memory(in=outM, load=writeM, address=addressM, out=memOut);
}`,
  'ALU.hdl': `CHIP ALU {
    IN  x[16], y[16], zx, nx, zy, ny, f, no;
    OUT out[16], zr, ng;

    PARTS:
    Mux16(a=x, b=false, sel=zx, out=x1);
    Not16(in=x1, out=notX1);
    Mux16(a=x1, b=notX1, sel=nx, out=x2);

    Mux16(a=y, b=false, sel=zy, out=y1);
    Not16(in=y1, out=notY1);
    Mux16(a=y1, b=notY1, sel=ny, out=y2);

    Add16(a=x2, b=y2, out=addXY);
    And16(a=x2, b=y2, out=andXY);
    Mux16(a=andXY, b=addXY, sel=f, out=fOut);

    Not16(in=fOut, out=notFOut);
    Mux16(a=fOut, b=notFOut, sel=no, out=out, out[0..7]=low8, out[8..15]=high8, out[15]=ng);

    Or8Way(in=low8, out=orLow);
    Or8Way(in=high8, out=orHigh);
    Or(a=orLow, b=orHigh, out=notZr);
    Not(in=notZr, out=zr);
}`,
};

export const PYTHON_ASSEMBLER = `import os
import sys

COMP_TABLE = {
    "0": "0101010", "1": "0111111", "-1": "0111010",
    "D": "0001100", "A": "0110000", "M": "1110000",
    "!D": "0001101", "!A": "0110001", "!M": "1110001",
    "-D": "0001111", "-A": "0110011", "-M": "1110011",
    "D+1": "0011111", "A+1": "0110111", "M+1": "1110111",
    "D-1": "0001110", "A-1": "0110010", "M-1": "1110010",
    "D+A": "0000010", "A+D": "0000010", "D+M": "1000010", "M+D": "1000010",
    "D-A": "0010011", "D-M": "1010011", "A-D": "0000111", "M-D": "1000111",
    "D&A": "0000000", "A&D": "0000000", "D&M": "1000000", "M&D": "1000000",
    "D|A": "0010101", "A|D": "0010101", "D|M": "1010101", "M|D": "1010101",
}

DEST_TABLE = {
    "": "000", "M": "001", "D": "010", "MD": "011", "DM": "011",
    "A": "100", "AM": "101", "MA": "101", "AD": "110", "DA": "110",
    "AMD": "111", "ADM": "111",
}

JUMP_TABLE = {
    "": "000", "JGT": "001", "JEQ": "010", "JGE": "011",
    "JLT": "100", "JNE": "101", "JLE": "110", "JMP": "111",
}

def build_predefined_symbols():
    symbols = {
        "SP": 0, "LCL": 1, "ARG": 2, "THIS": 3, "THAT": 4,
        "SCREEN": 16384, "KBD": 24576,
    }
    for i in range(16):
        symbols[f"R{i}"] = i
    return symbols

def clean_lines(raw_lines):
    cleaned = []
    for line in raw_lines:
        stripped = line.split("//")[0].strip()
        if stripped:
            cleaned.append(stripped)
    return cleaned

def assemble(asm_path):
    with open(asm_path, "r", encoding="utf-8") as f:
        lines = clean_lines(f.readlines())

    symbols = build_predefined_symbols()
    labels = {}
    variables = {}
    instructions = []

    rom_address = 0
    for line in lines:
        if line.startswith("(") and line.endswith(")"):
            label = line[1:-1].strip()
            symbols[label] = rom_address
            labels[label] = rom_address
        else:
            instructions.append(line)
            rom_address += 1

    next_ram = 16
    machine_code = []

    for line in instructions:
        if line.startswith("@"):
            symbol = line[1:].strip()
            if symbol.isdigit():
                address = int(symbol)
            else:
                if symbol not in symbols:
                    symbols[symbol] = next_ram
                    variables[symbol] = next_ram
                    next_ram += 1
                address = symbols[symbol]
            machine_code.append(f"0{address:015b}")
        else:
            dest, jump, comp_part = "", "", line
            if "=" in comp_part:
                dest, comp_part = comp_part.split("=", 1)
            if ";" in comp_part:
                comp_part, jump = comp_part.split(";", 1)
            machine_code.append(
                f"111{COMP_TABLE[comp_part.strip()]}{DEST_TABLE[dest.strip()]}{JUMP_TABLE[jump.strip()]}"
            )

    base_dir = os.path.dirname(os.path.abspath(asm_path))
    base_name = os.path.splitext(os.path.basename(asm_path))[0]
    with open(os.path.join(base_dir, f"{base_name}.hack"), "w", encoding="utf-8") as f:
        f.write("\\n".join(machine_code) + ("\\n" if machine_code else ""))

    with open(os.path.join(base_dir, "symbols.txt"), "w", encoding="utf-8") as f:
        f.write("LABELS\\n")
        for name, addr in labels.items():
            f.write(f"{name} = {addr}\\n")
        f.write("\\nVARIABLES\\n")
        for name, addr in variables.items():
            f.write(f"{name} = {addr}\\n")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(1)
    assemble(sys.argv[1])
`;

export const ASM_PRESETS = {
  'Box.asm (Capstone)': `(LOOP)
@24576
D=M
@WHITE
D;JEQ
@color
M=-1
@DRAW
0;JMP

(WHITE)
@color
M=0

(DRAW)
@16640
D=A
@addr
M=D
@20
D=A
@rows
M=D

(ROWLOOP)
@rows
D=M
@LOOP
D;JEQ

@color
D=M
@addr
A=M
M=D

@32
D=A
@addr
M=D+M

@rows
M=M-1
@ROWLOOP
0;JMP`,
  'Add.asm': `@2
D=A
@3
D=D+A
@0
M=D`,
  'Max.asm': `@R0
D=M
@R1
D=D-M
@OUTPUT_FIRST
D;JGT
@R1
D=M
@OUTPUT_D
0;JMP
(OUTPUT_FIRST)
@R0
D=M
(OUTPUT_D)
@R2
M=D
(INFINITE_LOOP)
@INFINITE_LOOP
0;JMP`,
  'Rect.asm': `@0
D=M
@INFINITE_LOOP
D;JLE
@counter
M=D
@SCREEN
D=A
@address
M=D
(LOOP)
@address
A=M
M=-1
@address
D=M
@32
D=D+A
@address
M=D
@counter
MD=M-1
@LOOP
D;JGT
(INFINITE_LOOP)
@INFINITE_LOOP
0;JMP`,
};

export const BOX_TEST_TST = `load Box.hack,
output-file BoxTest.out,
compare-to BoxTest.cmp,
output-list RAM[24576]%D1.6.1 RAM[16639]%D1.6.1 RAM[16640]%D1.6.1 RAM[16641]%D1.6.1 RAM[16642]%D1.6.1 RAM[16643]%D1.6.1 RAM[17248]%D1.6.1 RAM[17249]%D1.6.1;

set RAM[24576] 0,
repeat 1200 {
    ticktock;
}
output;

set RAM[24576] 65,
repeat 1200 {
    ticktock;
}
output;

set RAM[24576] 0,
repeat 1200 {
    ticktock;
}
output;`;

export const BOX_TEST_CMP = `|RAM[24576]|RAM[16639]|RAM[16640]|RAM[16641]|RAM[16642]|RAM[16643]|RAM[17248]|RAM[17249]|
|      0   |      0   |      0   |      0   |      0   |      0   |      0   |      0   |
|     65   |      0   |     -1   |     -1   |     -1   |      0   |     -1   |      0   |
|      0   |      0   |      0   |      0   |      0   |      0   |      0   |      0   |`;

export const PROJECT_REPORT_MD = `# Nand to Tetris - I (ETCCNT301) Capstone Project Report
## Make the Computer Draw a Box

- **Student Name:** Kumar Pratyush
- **University Roll Number:** 2501630008
- **Course:** Nand to Tetris - I (ETCCNT301)
- **School & University:** School of Engineering & Technology, K.R. Mangalam University
- **Personal Number (K):** 8 (last two digits of 2501630008)

---

## 1. Personal Parameter Calculations (K = 8)

- **Personal Number (K):** \`8\`
- **Part B Extra Feature:** \`8 mod 3 = 2\`. The assignment's K-mod-3 feature requirement must be checked against the original lab instructions before submission; this source project only implements the K mod 3 = 0 symbols.txt feature.
- **Part C Box Position & Dimensions:**
  - **Starting Row:** Row \`8\` (\`SCREEN + 32 * 8 = 16384 + 256 = 16640\`)
  - **Height:** \`20\` screen rows (Rows \`8\` through \`27\`)
  - **Width:** \`16 * ((8 mod 4) + 1) = 16\` pixels (\`1\` consecutive 16-bit word per row)
  - **Screen Address Range:** Word \`16640\` (Row 8, Word 0) to Word \`17248\` (Row 27, Word 0)

---

## 2. Part A: Hack Computer Architecture (HDL)

The Hack hardware platform integrates \`Memory.hdl\`, \`CPU.hdl\`, and \`Computer.hdl\`:
- **Memory.hdl:** Uses \`DMux4Way\` and \`Mux4Way16\` on \`address[13..14]\` to route memory operations across \`RAM16K\`, \`Screen\`, and \`Keyboard\`.
- **CPU.hdl:** Decodes A-instructions and C-instructions, controls the A and D registers and ALU, and evaluates status flags to drive PC jumps.
- **Computer.hdl:** Connects \`ROM32K\`, \`CPU\`, and \`Memory\` into a complete stored-program computer.

---

## 3. Part B: Two-Pass Python Assembler (\`assembler.py\`)

The included assembler performs label resolution in its first pass and translates A-instructions and C-instructions in its second pass. Note that its current additional feature exports labels and variables to \`symbols.txt\`, which is documented in the source as the K mod 3 = 0 variant. Since this student's K is 8 (K mod 3 = 2), confirm and implement the correct Part B variant from the instructor's assignment sheet.

---

## 4. Part C: Interactive Box Program (\`Box.asm\`)

\`Box.asm\` polls \`RAM[24576]\` (\`KBD\`) in an infinite loop. When a key is pressed, it writes black (\`-1\`) to the screen; otherwise it writes white (\`0\`). The program draws a 16-pixel-wide, 20-row-high rectangle beginning at screen row 8 (address 16640). It advances the screen pointer by 32 words after each row, matching the Hack screen memory layout.

---

## 5. Validation Note

Run the assembler and Hack CPU Emulator tests before submission. The comparison file in this adapted project updates the sampled screen addresses for K=8, but the full test output should be regenerated and verified in the official simulator.
`;

export const README_MD = `# Nand to Tetris Capstone — Kumar Pratyush (2501630008)

- **Personal Number (K):** 8
- **Box Geometry:** 16 × 20 pixels (1 word/row) starting at Row 8 (RAM 16640..17248)
- **Part B note:** The included assembler's symbols.txt export is labelled K mod 3 = 0 in the source. K=8 gives K mod 3 = 2; verify the required Part B feature from the assignment sheet.

## Run Assembler
\`\`\`bash
python assembler.py Box.asm
\`\`\`
`;
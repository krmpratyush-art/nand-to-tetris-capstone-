"""Hack assembler for the Nand to Tetris capstone.
K = 8; K % 3 == 2: warn when a label is declared more than once.
Usage: python assembler.py Box.asm
"""
import os
import sys

COMP = {
    "0":"0101010", "1":"0111111", "-1":"0111010", "D":"0001100", "A":"0110000", "M":"1110000",
    "!D":"0001101", "!A":"0110001", "!M":"1110001", "-D":"0001111", "-A":"0110011", "-M":"1110011",
    "D+1":"0011111", "A+1":"0110111", "M+1":"1110111", "D-1":"0001110", "A-1":"0110010", "M-1":"1110010",
    "D+A":"0000010", "A+D":"0000010", "D+M":"1000010", "M+D":"1000010", "D-A":"0010011", "D-M":"1010011",
    "A-D":"0000111", "M-D":"1000111", "D&A":"0000000", "A&D":"0000000", "D&M":"1000000", "M&D":"1000000",
    "D|A":"0010101", "A|D":"0010101", "D|M":"1010101", "M|D":"1010101",
}
DEST = {"":"000", "M":"001", "D":"010", "MD":"011", "DM":"011", "A":"100", "AM":"101", "MA":"101", "AD":"110", "DA":"110", "AMD":"111", "ADM":"111"}
JUMP = {"":"000", "JGT":"001", "JEQ":"010", "JGE":"011", "JLT":"100", "JNE":"101", "JLE":"110", "JMP":"111"}


def predefined():
    s = {"SP":0,"LCL":1,"ARG":2,"THIS":3,"THAT":4,"SCREEN":16384,"KBD":24576}
    s.update({f"R{i}":i for i in range(16)})
    return s


def source_lines(path):
    result=[]
    with open(path, encoding="utf-8") as f:
        for line_no, raw in enumerate(f, 1):
            text=raw.split("//",1)[0].strip()
            if text:
                result.append((line_no,text))
    return result


def assemble(path):
    rows=source_lines(path)
    symbols=predefined(); labels={}; variables={}; instructions=[]
    # Pass 1: labels and ROM addresses.
    rom=0
    for line_no, text in rows:
        if text.startswith("(") and text.endswith(")"):
            label=text[1:-1].strip()
            if not label or any(ch.isspace() for ch in label):
                raise ValueError(f"Line {line_no}: invalid label declaration")
            if label in symbols or label in labels:
                print(f"Warning: Line {line_no}: duplicate label '{label}'", file=sys.stderr)
                continue
            labels[label]=rom; symbols[label]=rom
        else:
            instructions.append((line_no,text)); rom += 1
    # Pass 2: A/C instruction translation and variable allocation.
    machine=[]; next_ram=16
    for line_no, text in instructions:
        try:
            if text.startswith("@"):
                token=text[1:].strip()
                if not token: raise ValueError("empty A-instruction")
                if token.isdigit(): address=int(token)
                else:
                    if token not in symbols:
                        if not token.replace("_", "a").isalnum() or token[0].isdigit():
                            raise ValueError("invalid symbol")
                        symbols[token]=next_ram; variables[token]=next_ram; next_ram+=1
                    address=symbols[token]
                if not 0 <= address <= 32767: raise ValueError("A-instruction value must be 0..32767")
                machine.append(f"0{address:015b}")
            else:
                dest=""; jump=""; comp=text
                if "=" in comp: dest,comp=comp.split("=",1)
                if ";" in comp: comp,jump=comp.split(";",1)
                dest,comp,jump=dest.strip(),comp.strip(),jump.strip()
                if comp not in COMP: raise ValueError(f"invalid comp field '{comp}'")
                if dest not in DEST: raise ValueError(f"invalid dest field '{dest}'")
                if jump not in JUMP: raise ValueError(f"invalid jump field '{jump}'")
                machine.append("111"+COMP[comp]+DEST[dest]+JUMP[jump])
        except ValueError as exc:
            raise ValueError(f"Line {line_no}: {exc}") from exc
    folder=os.path.dirname(os.path.abspath(path)); base=os.path.splitext(os.path.basename(path))[0]
    out=os.path.join(folder,base+".hack")
    with open(out,"w",encoding="utf-8") as f: f.write("\n".join(machine)+("\n" if machine else ""))
    with open(os.path.join(folder,"symbols.txt"),"w",encoding="utf-8") as f:
        f.write("LABELS\n")
        for name,address in labels.items(): f.write(f"{name} = {address}\n")
        f.write("\nVARIABLES\n")
        for name,address in variables.items(): f.write(f"{name} = {address}\n")
    print(f"Assembled {path} -> {out} ({len(machine)} instructions)")

if __name__ == "__main__":
    if len(sys.argv)!=2:
        print("Usage: python assembler.py <file.asm>",file=sys.stderr); sys.exit(2)
    try: assemble(sys.argv[1])
    except (OSError,ValueError) as exc:
        print(exc,file=sys.stderr); sys.exit(1)

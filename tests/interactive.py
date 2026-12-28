"""Exercise the actual Node input stream in a Unix pseudo-terminal."""
import os
import pty
import select
import subprocess
import termios


def expect(master, fragment):
    output = b""
    while fragment not in output:
        assert select.select([master], [], [], 5)[0], output
        output += os.read(master, 4096)


master, slave = pty.openpty()
previous = termios.tcgetattr(slave)
with subprocess.Popen(
    ["node", "dist/examples/demo.js"], stdin=slave, stdout=slave, stderr=slave
) as demo:
    try:
        expect(master, b"Count 0")
        os.write(master, b"\x1b[A")
        expect(master, b"Count 1")
        os.write(master, b"\x03")
        assert demo.wait(5) == 0
        assert termios.tcgetattr(slave) == previous
    finally:
        demo.kill()
        os.close(slave)
        os.close(master)

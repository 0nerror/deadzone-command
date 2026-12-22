#!/usr/bin/env python3
"""Render every sprite from scratch and write ../src/00_atlas.js.

Needs Python 3 with numpy and Pillow. Takes roughly ten minutes.
Each step reads the sheet left in work/ by the step before it.
"""
import os, subprocess, sys

os.chdir(os.path.dirname(os.path.abspath(__file__)))
os.makedirs('work', exist_ok=True)
for n in range(1, 9):
    print(f'step {n} of 8', flush=True)
    subprocess.run([sys.executable, f'build{n}.py'], check=True)

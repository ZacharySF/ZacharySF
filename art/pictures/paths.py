#!/usr/bin/env python3
"""Turns simulated balances into the picture the ginseng banner dithers. Needs numpy.

    paths.py <balances.npy> <out.bin> <width> <height>

balances: one row per simulated month and one column per day, in dollars, starting with today. The more months pass
through a cell, the brighter it is. Same format as prepare.py; colour runs with the days. TOP and BOTTOM are the
dollars at the picture's edges, and heroes.mjs draws its zero line from the same two numbers.
"""
import struct
import sys
import zlib

import numpy as np

TOP, BOTTOM = 9900, -2600

balances, out, width, height = np.load(sys.argv[1]), sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
days = np.linspace(0, balances.shape[1] - 1, width)
light = np.zeros((height, width))
for x, day in enumerate(days):
    before = min(int(day), balances.shape[1] - 2)
    money = balances[:, before] + (balances[:, before + 1] - balances[:, before]) * (day - before)
    row = np.rint((TOP - money) / (TOP - BOTTOM) * (height - 1)).astype(int)
    light[:, x] = np.bincount(row[(row >= 0) & (row < height)], minlength=height)
soft = np.array([1, 4, 6, 4, 1]) / 16
light = np.apply_along_axis(lambda column: np.convolve(column, soft, mode="same"), 0, light)
light = np.clip(light / len(balances) * height / 5, 0, 1) ** 0.55

place = np.tile(np.linspace(0, 255, width).astype(np.uint8), (height, 1))
grid = struct.pack("<HH", width, height) + (light * 255).astype(np.uint8).tobytes() + place.tobytes()
open(out, "wb").write(zlib.compress(grid, 9))
print(out, width, height)

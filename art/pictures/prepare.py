#!/usr/bin/env python3
"""Turns a photo into the brightness and colour grid a banner dithers. Needs Pillow and numpy.

    prepare.py <photo> <out.bin> <width> <x0,y0,x1,y1> [gamma]

One byte of brightness and one of colour per cell, zlib-compressed after a width and height (uint16, little-endian).
The colour byte is where the pixel's hue sits on a palette's sweep: 0 red, 128 yellow, 255 blue.
"""
import struct
import sys
import zlib

import numpy as np
from PIL import Image

photo, out, width, box = sys.argv[1], sys.argv[2], int(sys.argv[3]), tuple(map(int, sys.argv[4].split(",")))
gamma = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
image = Image.open(photo).convert("RGB").crop(box)
height = round(width * image.height / image.width)
rgb = np.asarray(image.resize((width, height), Image.LANCZOS)).astype(float) / 255

light = (rgb @ [0.2126, 0.7152, 0.0722]) ** gamma
dark, bright = np.percentile(light, [2, 99.3])
light = np.clip((light - dark) / (bright - dark), 0, 1)
light[light < 0.12] = 0  # a photo's black background stays black

high, low = rgb.max(2), rgb.min(2)
spread = np.where(high - low == 0, 1, high - low)
r, g, b = rgb.transpose(2, 0, 1)
hue = np.where(high == r, ((g - b) / spread) % 6, np.where(high == g, (b - r) / spread + 2, (r - g) / spread + 4)) * 60
# red 345..15 -> 0, yellow 45 -> 0.5, green to blue 120..250 -> 1, magenta back toward red
place = np.interp((hue + 15) % 360, [0, 25, 60, 110, 270, 320, 360], [0, 0.12, 0.5, 0.95, 1, 0.25, 0])

grid = struct.pack("<HH", width, height) + (light * 255).astype(np.uint8).tobytes() + (place * 255).astype(np.uint8).tobytes()
open(out, "wb").write(zlib.compress(grid, 9))
print(out, width, height)

# Sound measures

Written by `node make-sounds.mjs` from the samples `sounds.mjs` makes, before AAC encoding. The frequency figures come from one FFT of the whole sound; the centroid is weighted by energy.

Limits: under 2% of the energy above 6 kHz; under 15% below 200 Hz (30% for drop, shake and worry); the peak no sooner than 2 ms in; peaks from -24 to -14 dBFS for move, step, count and button, -18 to -9 for turn, squeeze, refuse, land, pocket, hop, tumble, pause and resume, and -12 to -3 for the rest.

| Sound       | Length (ms) | Peak (dBFS) | RMS (dBFS) | Peak at (ms) | Centroid (Hz) | Above 6 kHz | Below 200 Hz |
| ----------- | ----------: | ----------: | ---------: | -----------: | ------------: | ----------: | -----------: |
| arrive      |         560 |        -8.0 |      -23.2 |          6.3 |          1007 |       0.00% |        0.00% |
| best        |        1210 |        -5.0 |      -21.1 |        359.7 |          1113 |       0.00% |        0.00% |
| button      |          50 |       -18.0 |      -31.7 |          3.8 |           828 |       0.00% |        0.00% |
| chain       |         240 |       -10.0 |      -18.9 |         42.6 |           663 |       0.00% |        0.00% |
| count       |          80 |       -17.0 |      -34.0 |          3.7 |          1242 |       0.00% |        0.00% |
| crackle     |         290 |       -10.0 |      -29.3 |         42.2 |          1683 |       0.00% |        0.00% |
| drop        |         160 |        -6.0 |      -22.1 |         64.9 |           544 |       0.06% |        0.14% |
| hop         |          50 |       -14.0 |      -26.8 |          5.0 |           755 |       0.00% |        0.00% |
| land        |         120 |       -15.0 |      -30.9 |          4.3 |           494 |       0.00% |        0.01% |
| level       |         490 |        -8.0 |      -24.4 |          5.2 |          1390 |       0.00% |        0.00% |
| move        |          38 |       -22.0 |      -35.5 |          3.7 |           611 |       0.00% |        0.02% |
| over        |        1150 |        -8.0 |      -23.1 |         11.7 |           446 |       0.00% |        0.00% |
| pause       |         120 |       -13.0 |      -26.0 |         54.9 |           739 |       0.00% |        0.00% |
| pocket      |         140 |       -13.0 |      -22.6 |         15.9 |           564 |       0.00% |        0.00% |
| refuse      |          60 |       -15.0 |      -28.8 |          5.8 |           343 |       0.00% |        0.78% |
| relief      |         300 |        -8.0 |      -25.2 |         68.9 |          1402 |       0.01% |        0.05% |
| resume      |         120 |       -13.0 |      -26.0 |          4.9 |           739 |       0.00% |        0.00% |
| row-1       |         630 |       -10.0 |      -27.4 |          9.8 |           727 |       0.00% |        0.00% |
| row-2       |         700 |        -6.0 |      -24.4 |         34.7 |           813 |       0.00% |        0.00% |
| row-3       |         780 |        -4.5 |      -22.5 |         65.2 |           874 |       0.00% |        0.00% |
| row-4       |        1000 |        -4.0 |      -20.9 |        154.9 |           963 |       0.00% |        0.00% |
| shake       |         900 |        -6.0 |      -24.8 |        110.2 |           512 |       0.01% |        2.22% |
| squeeze     |         110 |       -12.0 |      -28.5 |          7.4 |           813 |       0.00% |        0.00% |
| start       |         370 |        -8.0 |      -23.5 |          6.0 |           836 |       0.00% |        0.00% |
| static-full |         650 |        -6.5 |      -20.9 |        248.5 |          1388 |       0.00% |        0.00% |
| step        |          25 |       -23.5 |      -35.6 |          4.0 |           446 |       0.00% |        0.14% |
| tumble      |          45 |       -14.0 |      -26.8 |          3.1 |           401 |       0.00% |        0.32% |
| turn        |          70 |       -15.0 |      -25.4 |         18.0 |           566 |       0.00% |        0.00% |
| worry       |         350 |       -11.0 |      -23.3 |         22.4 |           358 |       0.00% |        0.00% |

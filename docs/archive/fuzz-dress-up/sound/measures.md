# Sound measures

`make-sounds.mjs` writes this file on every run, so a change made here by hand is lost.

| Sound          | Length (ms) | Peak (dBFS) | RMS (dBFS) | Centroid (Hz) | 250 to 900 Hz | Above 6 kHz |
| -------------- | ----------: | ----------: | ---------: | ------------: | ------------: | ----------: |
| tab            |          55 |        -6.9 |      -23.0 |          1255 |          9.4% |        0.1% |
| button         |          70 |        -7.5 |      -22.0 |           677 |         91.1% |        0.0% |
| page           |          90 |       -11.5 |      -24.8 |          1430 |         12.7% |        0.0% |
| undo           |         125 |        -9.1 |      -22.0 |           623 |         96.0% |        0.0% |
| restart        |         280 |       -11.7 |      -24.0 |          1031 |         59.1% |        0.0% |
| lift           |          60 |       -15.1 |      -21.5 |           647 |        100.0% |        0.0% |
| miss           |         100 |       -11.4 |      -24.9 |          1667 |          5.4% |        0.0% |
| hat-on         |         165 |        -8.8 |      -21.0 |           442 |         98.7% |        0.0% |
| hat-off        |         110 |        -7.0 |      -23.0 |           866 |         66.6% |        0.0% |
| glasses-on     |         190 |        -8.4 |      -23.5 |           773 |         93.0% |        0.0% |
| glasses-off    |         120 |        -8.3 |      -23.0 |           676 |         97.0% |        0.0% |
| neck-on        |         185 |       -10.6 |      -23.0 |           909 |         57.8% |        0.0% |
| neck-off       |         120 |       -10.0 |      -23.0 |           948 |         53.4% |        0.0% |
| face-on        |          75 |       -12.3 |      -21.0 |           821 |         99.3% |        0.0% |
| face-off       |          55 |       -11.8 |      -21.5 |           786 |         96.5% |        0.0% |
| cling          |         110 |        -8.7 |      -22.0 |           775 |         54.5% |        0.0% |
| cling-off      |          90 |       -10.1 |      -23.0 |           734 |         55.4% |        0.0% |
| seat-on        |         225 |        -7.9 |      -21.0 |           366 |         98.8% |        0.0% |
| seat-off       |          80 |       -10.6 |      -20.0 |           377 |         99.7% |        0.0% |
| backdrop       |         310 |        -9.2 |      -23.0 |           617 |         78.9% |        0.0% |
| cut            |         245 |        -8.0 |      -24.5 |          2209 |          8.3% |        0.0% |
| dye            |         200 |       -15.9 |      -21.0 |           535 |        100.0% |        0.0% |
| pattern        |         245 |       -16.1 |      -22.0 |           623 |         99.9% |        0.0% |
| charge-1       |         270 |       -13.4 |      -22.0 |           555 |         96.9% |        0.0% |
| charge-2       |         300 |       -12.0 |      -22.3 |           729 |         94.9% |        0.0% |
| charge-3       |         340 |        -7.6 |      -22.3 |          1006 |         84.6% |        0.0% |
| calm           |         260 |       -10.9 |      -24.0 |          1143 |         60.1% |        0.0% |
| charging       |        1400 |       -12.8 |      -24.5 |           487 |         82.6% |        0.0% |
| spark          |          40 |       -10.6 |      -32.0 |          2942 |          1.5% |        0.5% |
| hop            |          60 |        -6.8 |      -20.0 |           557 |         89.1% |        0.0% |
| wish-1         |         600 |        -8.7 |      -21.5 |           545 |         96.1% |        0.0% |
| wish-2         |         600 |        -8.8 |      -22.0 |           690 |         95.6% |        0.0% |
| wish-3         |         600 |        -9.9 |      -22.5 |           812 |         96.7% |        0.0% |
| wish-off       |         165 |        -8.6 |      -21.5 |           380 |         99.4% |        0.0% |
| dislike        |         190 |        -9.1 |      -22.0 |           406 |         75.8% |        0.0% |
| perfect        |         620 |        -3.5 |      -17.3 |           707 |         83.8% |        0.0% |
| bell           |         700 |        -7.3 |      -21.5 |           831 |         89.8% |        0.0% |
| hello          |         400 |        -7.1 |      -24.8 |           629 |         88.0% |        0.0% |
| ta-da          |         920 |        -3.5 |      -19.2 |           727 |         90.7% |        0.0% |
| star-1         |         300 |        -6.1 |      -19.0 |           791 |         49.9% |        0.0% |
| star-2         |         300 |        -5.4 |      -18.5 |          1012 |         47.6% |        0.0% |
| star-3         |         300 |        -4.7 |      -18.0 |          1142 |         55.4% |        0.0% |
| no-star        |          80 |       -12.5 |      -21.5 |           338 |         94.8% |        0.0% |
| gift           |         700 |        -3.5 |      -19.1 |           917 |         62.1% |        0.0% |
| goodbye        |         400 |        -6.6 |      -24.8 |           729 |         82.1% |        0.0% |
| shutter        |         120 |        -7.1 |      -22.0 |           940 |         69.8% |        0.1% |
| print          |         220 |       -10.8 |      -23.0 |           696 |         74.7% |        0.0% |
| save           |         200 |        -9.5 |      -21.0 |           618 |         70.8% |        0.0% |
| delete         |         240 |       -10.9 |      -24.0 |          1177 |         29.0% |        0.0% |
| surprise       |         410 |        -7.0 |      -21.0 |           777 |         88.2% |        0.0% |
| house          |         570 |        -9.0 |      -20.3 |           554 |         97.6% |        0.0% |
| door           |         220 |        -6.7 |      -22.0 |           387 |         86.6% |        0.0% |
| paint          |         270 |       -10.4 |      -24.8 |           843 |         65.3% |        0.0% |
| floor-on       |         250 |        -8.3 |      -22.0 |           366 |         94.2% |        0.0% |
| rug-on         |         290 |       -12.5 |      -24.5 |           713 |         69.3% |        0.0% |
| rug-off        |         160 |       -12.7 |      -24.9 |           896 |         57.5% |        0.0% |
| window-on      |         200 |       -10.5 |      -24.8 |           949 |         57.3% |        0.0% |
| hang           |         165 |        -6.8 |      -23.0 |           648 |         94.6% |        0.0% |
| above-on       |         260 |       -11.8 |      -24.8 |           661 |         97.6% |        0.0% |
| place          |         210 |        -9.1 |      -21.7 |           374 |         95.0% |        0.0% |
| place-off      |         120 |       -15.1 |      -23.0 |           344 |         99.7% |        0.0% |
| loom           |         730 |        -9.4 |      -21.5 |           669 |         94.2% |        0.0% |
| answer-swish   |         280 |       -14.7 |      -29.3 |          1060 |         37.0% |        0.0% |
| answer-tink    |         220 |       -14.5 |      -27.6 |           804 |         98.2% |        0.0% |
| answer-tinkle  |         330 |       -17.9 |      -29.1 |           862 |         68.9% |        0.0% |
| answer-twinkle |         420 |       -18.7 |      -31.0 |          1123 |         50.7% |        0.0% |
| answer-tick    |         430 |       -17.1 |      -29.2 |           767 |         95.9% |        0.0% |
| answer-creak   |         350 |       -12.7 |      -26.7 |           646 |         75.6% |        0.0% |
| answer-boing   |         310 |       -12.1 |      -23.5 |           339 |         98.9% |        0.0% |
| answer-rustle  |         300 |       -13.1 |      -30.4 |          1677 |         10.2% |        0.0% |
| answer-click   |         360 |       -20.1 |      -27.4 |           518 |         99.9% |        0.0% |
| answer-splash  |         350 |       -15.6 |      -27.5 |           862 |         74.5% |        0.0% |
| answer-whistle |         320 |       -19.9 |      -29.4 |           896 |         95.1% |        0.0% |
| answer-clack   |         320 |        -8.8 |      -25.4 |           544 |         82.5% |        0.0% |

The longest sound is `charging` at 1400 ms and the shortest is `spark` at 40 ms. The loudest is `perfect` at -17.3 dBFS RMS and the quietest is `spark` at -32.0 dBFS RMS. Every sound meets its targets.

The targets are a length within the range the design gives, a first and a last sample at zero, a peak no higher than -3 dBFS, an RMS of -25 to -19.5 dBFS (-20.5 to -15.5 for the celebrations `perfect`, `ta-da`, `star-1`, `star-2`, `star-3`, `gift`, -32 to -21.5 for the answers, and under -28 for `spark`), at least 45% of the energy from 250 to 900 Hz for a sound that carries a note, and under 3% above 6 kHz for every sound. A thing taken off must also be shorter than the same thing put on, and an answer must be no louder than `place`. The RMS is taken over a sound's whole length, and the centroid is the mean frequency of its power spectrum.

How loud a sound is heard is judged by the A-weighted energy of its loudest 200 ms. By that, `place` is at -27.5 dB and the answers run from -29.1 to -28.0 dB.

The sprite is 30.475 s long. Decoded back from `sprite.m4a` it is 30.488 s, which is the sprite padded to a whole AAC frame, and every sound sits within 0.0 ms of its start in `sprite.json`.

The draft music loop is 19.565 s long, peaks at -10.5 dBFS and has an RMS of -26.0 dBFS and a centroid of 639 Hz. It holds 0.000% of its energy above 5 kHz.

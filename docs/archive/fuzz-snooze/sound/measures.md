# What the sounds measure

Written by `node sound/make-sounds.mjs`. The 29 sounds are made from the recipes in [sounds.mjs](sounds.mjs) by [synth.mjs](synth.mjs), with no recording behind any of them. The sprite, [sprite.m4a](sprite.m4a), is 13.3 seconds and 154 KB, and [sprite.json](sprite.json) says where each sound begins in it and how long it is, in milliseconds.

Nobody has listened to them. The numbers say how long and how loud each is, not whether it sounds right.

| Sound   | When                                                                      | How often    | Length, ms | Peak, dB | Loudness, dB | Centered on, Hz | Share a phone plays |
| ------- | ------------------------------------------------------------------------- | ------------ | ---------- | -------- | ------------ | --------------- | ------------------- |
| spark   | You send up a spark.                                                      | all the time | 65         | -15.8    | -27.7        | 1,197           | 100%                |
| wake-1  | A sleepyhead wakes.                                                       | often        | 240        | -9.3     | -20.8        | 495             | 100%                |
| wake-2  | A sleepyhead wakes within 1.5 seconds of the one before, 1 up the ladder. | often        | 240        | -9       | -20.8        | 555             | 100%                |
| wake-3  | A sleepyhead wakes within 1.5 seconds of the one before, 2 up the ladder. | often        | 240        | -9       | -20.9        | 623             | 100%                |
| wake-4  | A sleepyhead wakes within 1.5 seconds of the one before, 3 up the ladder. | now and then | 240        | -9.4     | -20.9        | 739             | 100%                |
| wake-5  | A sleepyhead wakes within 1.5 seconds of the one before, 4 up the ladder. | now and then | 240        | -8.8     | -20.8        | 828             | 100%                |
| wake-6  | A sleepyhead wakes within 1.5 seconds of the one before, 5 up the ladder. | now and then | 240        | -9.1     | -20.8        | 984             | 100%                |
| wake-7  | A sleepyhead wakes within 1.5 seconds of the one before, 6 up the ladder. | now and then | 240        | -8.7     | -20.8        | 1,104           | 100%                |
| wake-8  | A sleepyhead wakes within 1.5 seconds of the one before, 7 up the ladder. | now and then | 240        | -9.2     | -20.8        | 1,238           | 100%                |
| stir    | A deep sleeper takes its first spark and stirs.                           | often        | 150        | -11.3    | -21.7        | 404             | 100%                |
| yawn    | A yawner sends down a yawn.                                               | often        | 470        | -13.4    | -22          | 541             | 100%                |
| pop     | A spark pops a yawn.                                                      | now and then | 60         | -9.3     | -23.8        | 1,255           | 98%                 |
| drowsy  | A yawn reaches you.                                                       | now and then | 500        | -11.6    | -21.3        | 518             | 100%                |
| wide    | You wake up again.                                                        | now and then | 175        | -11.8    | -21.3        | 684             | 100%                |
| rock    | A tumbler starts to rock.                                                 | often        | 470        | -10      | -26.7        | 501             | 100%                |
| roll    | A tumbler rolls out of the flock.                                         | often        | 370        | -15      | -25.1        | 781             | 100%                |
| land    | A sleepyhead lands on your rug.                                           | now and then | 180        | -6.1     | -21.3        | 539             | 70%                 |
| push    | You start to push a sleepyhead on your rug.                               | now and then | 250        | -13.3    | -27.8        | 1,193           | 96%                 |
| ready   | Your static is full.                                                      | now and then | 400        | -10.6    | -23.3        | 1,764           | 100%                |
| jolt    | You press Jolt with static full.                                          | rarely       | 350        | -3.7     | -17.8        | 2,033           | 91%                 |
| wave    | A new flock comes in.                                                     | now and then | 490        | -11.9    | -20.8        | 724             | 100%                |
| cleared | The whole flock is awake.                                                 | now and then | 495        | -6.6     | -20.3        | 811             | 100%                |
| low     | The flock comes within 2 widths of your rug, once a wave.                 | rarely       | 360        | -9.5     | -21.2        | 475             | 100%                |
| over    | A sleepyhead in the flock reaches your rug, and you nod off.              | rarely       | 1710       | -9.3     | -20.3        | 581             | 92%                 |
| best    | A game ends with a new best.                                              | rarely       | 830        | -6       | -20.7        | 983             | 100%                |
| start   | A game starts.                                                            | rarely       | 200        | -12.7    | -22.6        | 937             | 100%                |
| pause   | The game pauses.                                                          | rarely       | 150        | -15.5    | -26.7        | 591             | 100%                |
| resume  | The game resumes.                                                         | rarely       | 150        | -15.6    | -26.7        | 635             | 100%                |
| button  | You press a button on a card or in the settings.                          | now and then | 45         | -16.9    | -29.5        | 1,025           | 100%                |

## Checks

| Check                                                                         | Holds |
| ----------------------------------------------------------------------------- | ----- |
| No sound's peak is over 1 decibel under full.                                 | Yes   |
| The loudest sound is the jolt, which is rare.                                 | Yes   |
| The spark, which plays all the time, is at least 6 decibels under every wake. | Yes   |
| Each rung of the wake ladder is as loud as the first, within 2 decibels.      | Yes   |
| Every sound has at least half its energy from 300 to 5,000 hertz.             | Yes   |
| No sound that plays often is over half a second long.                         | Yes   |
| The end of a game is the longest sound, and under 2 seconds.                  | Yes   |

Rare sounds: jolt, low, over, best, start, pause, resume.

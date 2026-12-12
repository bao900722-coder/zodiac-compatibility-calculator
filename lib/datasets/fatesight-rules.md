# Scoring rules

These are all the rules that produce `sun-sign-compatibility-78-pairs.csv`, as written in Fatesight's code on 24 November 2026. They form an explicit rule table: each score is a fixed value for a stated relation between two signs. Nothing is random, and swapping the two signs gives the same result.

Fatesight set the values by hand. They were not derived from, or tested against, data about couples.

## 1. Each sign's element and modality

Elements repeat fire, earth, air, water from Aries. Modalities repeat cardinal, fixed, mutable from Aries.

| Sign | Element | Modality |
|---|---|---|
| Aries | fire | cardinal |
| Taurus | earth | fixed |
| Gemini | air | mutable |
| Cancer | water | cardinal |
| Leo | fire | fixed |
| Virgo | earth | mutable |
| Libra | air | cardinal |
| Scorpio | water | fixed |
| Sagittarius | fire | mutable |
| Capricorn | earth | cardinal |
| Aquarius | air | fixed |
| Pisces | water | mutable |

## 2. Temperament: the two elements

| Relation | When | Score |
|---|---|---|
| `same` | Both signs have the same element | 90 |
| `supporting` | Fire with air, or earth with water | 80 |
| `different` | Any other pair: fire with earth, fire with water, earth with air, air with water | 55 |

## 3. Everyday pace: the two modalities

| Modality pair | Score |
|---|---|
| cardinal and cardinal | 60 |
| fixed and fixed | 60 |
| mutable and mutable | 70 |
| cardinal and fixed | 70 |
| cardinal and mutable | 85 |
| fixed and mutable | 80 |

## 4. Overall score

`overall = round((temperament + pace) / 2)`

Halves round up, as JavaScript's `Math.round` does. For example, 55 and 70 average 62.5, which becomes 63.

Across the 78 pairs the overall score takes nine values, from 58 to 88:

| Overall | Pairs |
|---|---|
| 58 | 8 |
| 63 | 12 |
| 68 | 8 |
| 70 | 12 |
| 75 | 14 |
| 80 | 12 |
| 83 | 4 |
| 85 | 4 |
| 88 | 4 |

## 5. Bands

| Band | Overall score | Label on the site | Pairs |
|---|---|---|---|
| `natural` | 80 and above | A natural pairing | 24 |
| `strong` | 73 to 79 | A strong pairing | 14 |
| `growing` | 66 to 72 | A pairing that grows with care | 20 |
| `work` | 65 and below | A pairing that takes work | 20 |

## 6. Wheel angle

The angle columns describe where the two signs sit on the zodiac wheel. They do not enter the score.

With Aries at position 0 through Pisces at 11:

`wheel_distance_signs = min(|i - j|, 12 - |i - j|)` and `angle_degrees = wheel_distance_signs × 30`

| Distance | Angle | Aspect name |
|---|---|---|
| 0 | 0° | same sign |
| 1 | 30° | semi-sextile |
| 2 | 60° | sextile |
| 3 | 90° | square |
| 4 | 120° | trine |
| 5 | 150° | quincunx |
| 6 | 180° | opposition |

## 7. Rules the site also uses, outside this dataset

**Two full birth dates.** When both birth dates are known, the site adds two rules based on the Moon's phase on each birthday, taken at noon UTC. The overall score is then the rounded mean of all four rules, and the same bands apply.

- **Emotional rhythm.** The gap between the two birthdays in the Moon's cycle (29.530588861 days), measured the shorter way round and rounded to the nearest eighth of the cycle. Together: 90. Close (45°): 80. Quarter (90°): 60. Wide (135°): 70. Opposite (180°): 80.
- **Give and take.** Both born while the Moon was waxing: 85. Both born while it was waning: 85. One of each: 70.

**No sign for the partner.** When the partner's sign is not known, the site's quiz asks two questions about how the partner acts and reads the answers as styles. How they are when upset: flaring up and moving on reads as fire, going quiet as earth, wanting to talk as air, feeling it deeply as water. How they handle change: starting it reads as cardinal, digging in as fixed, going with the flow as mutable. Rules 2 to 5 then apply to those styles.

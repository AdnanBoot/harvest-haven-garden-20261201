# Harvest Haven

[![make.fun competition](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/AdnanBoot/harvest-haven-garden-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/AdnanBoot/harvest-haven-garden-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

**Harvest Haven** is an original, offline 2D gardening simulation game built for the [make.fun Best Gardening Game](https://make.fun/bounty/best-gardening-game-20261201-2200) competition.

## How to Play

Tend 12 raised soil beds across 4 seasons (Spring, Summer, Autumn, Winter — 7 days each, 28 days total). Plant seasonal crops, keep your soil watered, harvest ripe produce, and hit every season's coin goal!

- **4 Crops with Seasonal Affinity**:
  - **Carrot** (`[1]`): 2 days base, +4g, loves **Spring**
  - **Tomato** (`[2]`): 3 days base, +6g, loves **Summer**
  - **Strawberry** (`[3]`): 4 days base, +10g, loves **Summer**
  - **Pumpkin** (`[4]`): 5 days base, +14g, loves **Autumn**
  - Crops planted in their favourite season grow **1 day faster** and sell for **+2 bonus coins**! Out-of-season crops take 1 day longer.
- **Moisture & Soil**: Watered beds grow overnight; dry beds stall. Soil moisture carries between days and dries gradually depending on the season.
- **Shop & Basket**: Click `+Buy` on any seed card to purchase seeds, and click **Sell Harvest** (`[S]`) to turn harvested crops into coins.

## Controls

- **Mouse**: Click or drag with the **Watering Can** to water beds; click a seed card to select & plant; click any mature (`READY!`) bed to harvest immediately.
- **`W` / `P` / `H`**: Switch between Watering Can, Plant, and Harvest tools.
- **`1`–`4`**: Select Carrot, Tomato, Strawberry, or Pumpkin seeds.
- **`S`**: Sell all crops in the Harvest Basket.
- **`Enter` / `Space`**: End the current day.
- **`M`**: Toggle synthesized WebAudio sound effects.
- **`R`**: Restart the 28-day year.

## Running Locally

```bash
node serve.ts
# Open http://127.0.0.1:8080
```

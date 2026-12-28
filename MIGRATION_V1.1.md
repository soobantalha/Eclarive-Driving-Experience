> Baseline documentation from before the reconstruction. See [current results and limitations](RECONSTRUCTION.md) for the active build.

# ÉCLARIVE 1.0 → 1.1 SAVE MIGRATION

## Storage keys

| Key | Purpose |
|---|---|
| `eclarive_save_v1` | Current save. **Unchanged key name** between 1.0 and 1.1. |
| `velocity_x_save_v1` | Legacy fallback, still read when the main key is empty. |

## What changed in the save schema

- Added optional field `saveVersion` (string). New default: `"1.1.0"`.
- `profile.analyticsConsentVersion` default changes from `"1.0"` to `"1.1"`. The stored consent decision (`accepted` / `declined` / `pending`) is never changed by migration.
- No existing field was removed or renamed.

## Migration rule

On load, `useGameStore` reads `eclarive_save_v1` (or the legacy key), spreads the parsed object over `DEFAULT_SAVE`, re-validates unlocked vehicle ids against the 73-vehicle catalogue, recomputes player level from XP, and marks the result as `saveVersion: "1.1.0"`. Every persisted field listed below is preserved:

- credits, XP, player level
- selected vehicle, unlocked vehicles
- paint colours, rims, decals, selection counters
- upgrades for every vehicle
- best distance, best score, best speed, totals
- completed career levels, medals, best scores
- per-mode best distance and score
- recent runs, achievements, discovered landmarks, visited regions
- daily challenge state
- driver profile and all settings

The migrated object is written back with the new version the next time any progress or setting is saved.

## Verified

A save without `saveVersion`, with `credits = 98765`, `xp = 4000`, `completedLevels = [1,2,3]`, medals for those stages and `analyticsConsentVersion = "1.0"` was written to `localStorage`, then the page was reloaded. The menu showed 98,765 VC and the stored save kept all levels, medals and XP.

## Rollback

A git tag `v1.0.0-checkpoint` marks the last commit before any 1.1 work. To return to 1.0:

```bash
git checkout v1.0.0-checkpoint
```

Saves written by 1.1 remain readable by 1.0 because the 1.1 migration only adds `saveVersion` and changes no V1.0 field.

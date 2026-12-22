# Branches

`main` is the whole game. Three branches each hold one part of it and nothing else:

| Branch | Holds only | Contents |
| --- | --- | --- |
| `graphics` | `city/graphics/` | Sky, light, night, weather, road surfaces, materials, quality levels |
| `cities` | `cities/` | Suva, Lautoka |
| `towns` | `towns/` | Nadi, Denarau, Sigatoka, Ba, Tavua, Vatukoula, Rakiraki, Nausori, Navua, Pacific Harbour, Korovou |

Push to one of these branches and only the files changed there go into `main`. Work on Suva changes `cities/suva/` in
`main` and leaves everything else as it was.

## How it works
`tools/branch-sync.py` does the work, and `.github/workflows/publish.yml` on each branch runs it after a push.

```sh
python3 tools/branch-sync.py publish cities    # cities branch -> main: merge its folder, run all checks, push
python3 tools/branch-sync.py refresh cities    # main -> cities branch: bring in changes made to cities/ in main
```

- `publish` stops without touching `main` if a check fails or the same lines were changed in both places.
- Files outside a branch's own folder are ignored.
- These branches share no history with `main`. Never merge them with `git merge` or a pull request: use the script.
- The branches can't run the game on their own. To see work in the game, use a checkout of `main` with that folder copied in.

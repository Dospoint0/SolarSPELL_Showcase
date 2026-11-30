# Naif Lohani · My work at SolarSPELL

[Open the live showcase](https://dospoint0.github.io/SolarSPELL_Showcase/)

An internship portfolio covering search and discovery, reader experience, and usage logging for the SolarSPELL offline digital library. The contribution index links to each feature or engineering note. Add future contributions to this index and give each corresponding section a unique anchor in `site/index.html`.

The theme picker follows the device by default and remembers an explicit light or dark choice when browser storage is available. Open **SolarSPELL Portfolio.html** directly in a modern browser. It includes all fonts, code, and the SQLite engine, and works offline.

## Try the change

1. Open **Run the simulator** and choose **Add category**. Keep the suggested Audience category and its two values.
2. Select **Students** in the new filter to see four matching sample records. Switch to **Hard-coded** to see the missing control.
3. Rename Language to Locale. The metadata-driven form follows the new name and preserves record associations. The fixed form still offers Language. Edit the values, remove a category, or reset the database to repeat the experiment.

## What the exhibit models

The search implementation discovers logical categories from distinct names in `metadata_type` and their values from `metadata`. Rust collects the results into categories that Askama iterates over. Physical log-table column discovery is a separate part of the internship work, covered in the field notes.

The workbench executes the two discovery queries with SQLite compiled to WebAssembly. Both modes use the same eight fictional resources. A three-category baseline models the earlier fixed set of form fields. Values for each available field come from the same catalog in both modes. The comparison counts missing and obsolete category names. The historical template went from ten separate select declarations in c8612a5, including four placeholders, to one declaration inside a category loop in 2cc4de4.

Sample records have predefined example tags for Format, Language, Subject, and Audience. Custom vocabulary starts unassigned. Renaming a category retains existing record associations and deleting a value drops its associations. All edits are in memory for the current visit.

## Source and local development

The source of the exhibit is in `site/`. D3 plots and animates the mechanical schematic, Tom Select provides searchable controls, and sql.js runs SQLite. The organization icon comes from the project’s existing `static/assets/images/logo_full.png`. The schematic and author monogram are drawn in code. All runtime assets are vendored. Third-party licenses are in `site/vendor/`.

Run these commands from the project directory:

```sh
node scripts/check.mjs
python3 -m http.server 8000 --directory site
```

Open http://localhost:8000/. Regenerate the portable HTML after making changes:

```sh
node scripts/standalone.mjs
```

## GitHub Pages

The repository publishes from the root of its `gh-pages` branch. Push edits to `main`. The included workflow checks the SQLite behavior, exercises both editions in Chrome, and publishes the tested `site/` tree to `gh-pages`. It then requests a Pages build and checks the published homepage against the checkout. You can also launch the workflow from the Actions tab. Relative asset URLs support project Pages paths.

## Provenance

The commit log covers all 11 commits authored as Dospoint0 on `naifs_branch` through `6d46631`. Verify them in the internship checkout with:

```sh
git log naifs_branch --author=Dospoint0 --reverse --oneline
git diff c8612a5 2cc4de4 -- src/advanced_search.rs templates/search.html
git show 6d46631 -- src/usage_logging.rs
```

The history and code descriptions were checked against the local repository. The exhibit ships original sample records and commit summaries. The source application's databases and usage logs are excluded.

D3 7.9.0, Tom Select 2.5.2, sql.js distribution commit `3067bdf1a0e292d5ad2bf2835358a5379fe878b4`, Instrument Serif, and Inter are bundled with their license texts.

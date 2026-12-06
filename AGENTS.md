# Agent guidance

This is a Hexo 8 + Butterfly static website deployed to GitHub Pages from `main` with GitHub Actions.

## Working with the site

- Keep changes focused and maintain the existing Hexo + Butterfly setup.
- Prefer edits to `_config.butterfly.yml`, `source/css/custom.css`, and Markdown under `source/` over changing theme internals.
- Check `npm run build` after editing code when the build environment is available.

## Codex commit attribution

When **Codex actually contributes** to a Git commit, retain the human contributor's usual Git identity and append this trailer to the commit message after a blank line:

```text
Co-authored-by: Codex <267193182+codex@users.noreply.github.com>
```

Use the trailer once per applicable commit. Do not apply it to unrelated commits or rewrite existing commit history solely to add attribution.

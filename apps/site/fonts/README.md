Archivo, cut from the variable fonts in `@fontsource-variable/archivo`, because the share images need fixed styles in TTF:

- `archivo-display.ttf`: italic, weight 900, width 112
- `archivo-text.ttf`: weight 500
- `archivo-bold.ttf`: weight 700

The site itself uses two styles that are cut to one weight and one width, which makes them a sixth of the size. `styles/fonts.css` loads them:

- `archivo-display.woff2`: italic, weight 900, width 112
- `archivo-heading.woff2`: weight 640, width 108

To cut them again, or to add one, install `fonttools[woff]` with pip and run this in `apps/site`:

```bash
files=node_modules/@fontsource-variable/archivo/files
fonttools varLib.instancer $files/archivo-latin-wdth-italic.woff2 wght=900 wdth=112 -o fonts/archivo-display.woff2
fonttools varLib.instancer $files/archivo-latin-wdth-normal.woff2 wght=640 wdth=108 -o fonts/archivo-heading.woff2
```

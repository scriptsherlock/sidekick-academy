# Assets and licences

All Pip, environment, island, lighthouse and course geometry is procedural source created for this project. Mara’s avatar and app/favicon graphics are CSS or original SVG. There are no imported character models, photos, illustrations, textures or audio recordings. Sounds are generated locally using Web Audio oscillators.

Fonts are installed as local package assets through Fontsource, shipped by the build, and do not contact a font service at runtime:

- DM Sans: SIL Open Font License 1.1. Package `@fontsource/dm-sans`; licence in `node_modules/@fontsource/dm-sans/LICENSE`.
- Lora: SIL Open Font License 1.1. Package `@fontsource/lora`; licence in `node_modules/@fontsource/lora/LICENSE`.
- Lucide icons: ISC licence. Package `lucide-react`; licence in its installed package.

React, Vite, Three.js, React Three Fiber, Drei and the other package dependencies retain their respective package licences. Exact installed versions and resolved artefact integrity are recorded in package-lock.json. This document records third-party asset use; it does not relicense those dependencies.

Redistributed font and icon licence notices are also copied into `public/licences/` and included unchanged in production builds.

# sanderdejong.github.io

[![Workflow Status](https://img.shields.io/github/actions/workflow/status/sanderdejong/sanderdejong.github.io/astro.yml?style=for-the-badge&logo=githubactions&logoColor=white)](https://github.com/sanderdejong/sanderdejong.github.io/actions/workflows/astro.yml)

Personal website built with [Astro](https://astro.build).

## 🚀 Development

Install dependencies:

```bash
yarn install
```

Start the development server:

```bash
yarn dev
```

Type-check and format:

```bash
yarn typecheck
yarn format
yarn format:check
```

## 🏗️ Build

Build the project for production:

```bash
yarn build
```

Preview the production build:

```bash
yarn preview
```

## 📦 Versioning & Releases

Version is tracked in `package.json` using Semantic Versioning (`X.Y.Z`):

- **Patch (`X.Y.Z`)**: Bug fixes or small tweaks to existing components.
- **Minor (`X.Y.0`)**: Adding something new to a component or visibly adjusting an existing page.
- **Major (`X.0.0`)**: Big overhauls, theme changes, or new pages.

Pushing any version bump in `package.json` to `main` automatically creates a `vX.Y.Z` tag and GitHub Release via [`.github/workflows/release.yml`](.github/workflows/release.yml).

## 📝 License

Copyright (c) 2026, Sander de Jong.

The source code is licensed under the [MIT License](LICENSE.md).

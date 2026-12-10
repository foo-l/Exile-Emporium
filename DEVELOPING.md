# How this works

There are 2 main parts of the app:

1. renderer: this is the HTML/Javascript-based UI rendered within the Electron container. This runs Vue.js, a React-like Javascript framework for rendering front-end.
2. main: includes the main app (written in Electron). Handles keyboard shortcuts, brings up the UI and overlays.

Note that these 2 both depend on each other, and one cannot run without the other.

# How to develop

The most up-to-date instructions can always be derived from CI:

[.github/workflows/main.yml](https://github.com/foo-l/Exiled-Exchange-2/blob/master/.github/workflows/main.yml) and [.github/workflows/test.yml](https://github.com/foo-l/Exiled-Exchange-2/blob/master/.github/workflows/test.yml)

Here's what that looks like as of 2023-12-03.

```shell
cd renderer
npm install
npm run dev

# In a second shell
cd main
npm install
npm run dev
```

## Verification and hooks

The common commands run from the root of the repository, with the Node version in `.nvmrc`. Each of them runs the command of the same name in `main` and then in `renderer`:

```shell
npm run setup        # npm ci in main and renderer
npm run lint
npm run check-types
npm run build
npm test             # unit tests of both
npm run test:e2e     # interface tests; needs the build, and once `npx playwright install chromium` in renderer
npm run verify:ocr-models --prefix main
npm run package      # setup, build, then the electron-builder package of main
```

Repository formatting and type-check hooks are configured in `.pre-commit-config.yaml` (`pre-commit run --all-files`).

## Formatting

```shell
npm run format
```

# How to build

```shell
cd renderer
npm install
npm run build

cd ../main
npm install
npm run build
# We want to sign with a distribution certificate to ensure other users can
# install without errors
CSC_NAME="Certificate name in Keychain" npm run package
```

# How to release a build

1. Commit all changes
2. Bump version in `main/package.json`
3. `npm i` in renderer & main (update `package-lock.json` with new version)
4. `npm run build` in renderer & main
5. Stage & commit bumped version
6. `git push`
7. `git tag vX.X.X`
8. `git push origin vX.X.X`
9. Open release page, create release with tag & title as text of tag & save as draft

# How to build yourself

From the root of the repository:

```shell
npm run package
```

It runs `npm run setup` (a clean `npm ci` in `main` and `renderer`), `npm run build`, then `npm run package --prefix main`. The installers are written to `main/dist`.

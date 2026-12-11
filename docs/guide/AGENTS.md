# docs/guide/

Getting started: download, quick start, one setup page per system (Windows, macOS, Linux) and one for GeForce NOW. A player reads these in order before the first price check.

- Feature descriptions go in `../features/`, fixes for problems in `../troubleshooting/`.
- A system or GeForce NOW page opens with what was tried on it and what was not (root `AGENTS.md`). Change those lines only with evidence from that system.
- The download links of `download.md` name the tag of `appVersion`, never `/releases/latest`, which leads to no release while the fork has only pre-releases. The page adds its pre-release note by itself when `appVersion` has a pre-release part.
- v0.17.0-beta.1 was published before the rename to Exile Emporium, so the download links keep its file names (`Exiled-Exchange-2-...`) and `download.md` opens with a notice about it. The section about Kvan7's app describes Exile Emporium and points to that notice for beta.1. The version bump to v0.17.0-beta.2 switches the file names to `Exile-Emporium-...` and removes the first paragraph of the notice and the sentence that points to it; the paragraph for people who have 0.17.0-beta.1 stays until v0.17.0 (`maintainers/status.md`, "Next steps").

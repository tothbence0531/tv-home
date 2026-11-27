# TV Home project guide

## Git and commit policy

- Never create a commit unless the user explicitly gives permission for that commit.
- Use this commit message convention: `action(feature): verb actions`.
- Example messages: `feat(settings): add new app support` and `test(home): update tests for home feature`.

## Project context

- TV Home is a locally used Chromium Manifest V3 extension that provides a TV-style home screen for a laptop connected to a television and controlled with a 2.4 GHz remote.
- Keep the project dependency-free unless a task clearly benefits from build tooling. Preserve the extension's existing browser and storage behavior when making changes.
- The app is used in kiosk mode. Make primary actions obvious on a large screen and usable without a mouse.
- The current app is plain HTML, CSS, and JavaScript. Prefer small, focused modules and reusable UI components or rendering helpers where they improve clarity.

## Interaction and accessibility

- Design for a directional pad, OK/Enter, and Back/Escape. Keep focus visible, predictable, and in a logical order; directional navigation should move to the nearest useful target.
- Every interactive control must be reachable and operable by keyboard. Use semantic HTML, accessible names, and appropriate focus states.
- Make focused, selected, disabled, loading, and error states visually distinct at TV viewing distance. Avoid tiny hit targets and dense text.
- Do not make a feature depend on hover, a pointer, or a keyboard shortcut. Shortcuts may supplement remote navigation.
- Keep behavior intuitive and consistent across shelves, dialogs, settings, and any on-screen keyboard.
- Keep the dashboard ready to resume after the laptop wakes: refresh time-sensitive values on `visibilitychange`, `pageshow`, or focus, and refresh network data only when stale. Avoid full-page reloads or rebuilding the whole dashboard just to resume.

## Security and external content

- Treat all external URLs, settings, imported backups, API responses, and page content as untrusted input. Validate schemes and expected hosts before using them.
- **Iframe safety:** Do not embed a remote page or media player in an iframe unless the task explicitly requires it and the origin is reviewed. Never construct iframe `src` from arbitrary user/imported/API data without strict HTTPS scheme and host allowlisting. Apply the narrowest practical `sandbox`, `allow`, and `referrerpolicy` attributes; grant no permissions by default. Do not weaken the iframe sandbox to make third-party content work without reviewing the security impact.
- Prefer ordinary outbound links for third-party sites. Open external destinations only from a clear user action and use safe link handling (`rel="noopener noreferrer"` when opening a new tab).
- Do not use `innerHTML` with untrusted strings. Prefer DOM APIs and `textContent`; sanitize content if HTML rendering is essential.
- Request only the browser permissions and host access needed for the feature. Do not expose secrets in source, logs, URLs, or exported data without clear user intent.

## Code organization and maintenance

- Keep extension pages and the manifest at the repository root so the unpacked extension URL stays stable. Put JavaScript under `src/js/` grouped into `core/`, `components/`, `data/`, `features/`, `pages/`, and `content/`; put authored styles under `src/styles/`.
- Keep UI components as small reusable DOM factories in `src/js/components/`. Feature modules own their event wiring and behavior, and receive cross-feature actions through initializer callbacks.
- Use Tailwind utilities for layout, spacing, sizing, and common states in HTML and component factories. Keep authored component CSS for the TV theme, artwork effects, animation, and complex focus treatments.
- `src/styles/tailwind.input.css` and source markup are the Tailwind sources. Build `src/styles/utilities.css` with `npm run build:css`; never edit the generated stylesheet directly. Commit the generated CSS so the unpacked extension works without a runtime build step.
- Use `npm run watch:css` while changing utility classes. Keep Tailwind as a development dependency; do not load a CSS framework at runtime.
- Keep files focused by responsibility. Extract repeated UI and logic into reusable components/helpers instead of growing a single application file.
- Treat **300 lines per source file as a review threshold**, not an automatic failure. Before growing a file beyond it, consider splitting it; if it remains cohesive, keep it together and explain the reason in the change.
- Keep HTML for structure, CSS for presentation, and JavaScript for behavior. Avoid inline scripts and styles unless there is a concrete extension-platform reason.
- Avoid comments that restate what the code already says. Add comments only when they explain non-obvious intent, a constraint, a security decision, a tricky algorithm, or a compatibility workaround. Keep any comment accurate as the code changes.
- Use descriptive names and small functions. Avoid duplicated state and logic; keep settings/defaults and shared constants in their existing dedicated locations where appropriate.
- Preserve a clear, predictable file structure. Place new code beside the feature it belongs to, and avoid adding folders or abstraction layers without a concrete need.
- Update README documentation when user-facing setup, controls, permissions, or behavior changes.

## Formatting and editor readability

- Format JavaScript, JSON, CSS, and HTML with Prettier using the repository's `.prettierrc.json`.
- Use the repository `.editorconfig`: UTF-8, LF line endings, final newline, and two-space indentation (with four spaces for Python if Python is introduced).
- Keep lines readable; Prettier's configured print width is a guide, not a reason to make dense expressions harder to understand.
- Preserve existing project conventions when touching unrelated areas, and format the files changed by a task.

## Change quality

- Keep changes scoped to the requested behavior and avoid unrelated redesigns.
- For each change, consider the kiosk context, remote-only operation, focus behavior, small-screen fallback, loading/error states, and offline or network-failure behavior.
- Do not add dependencies, permissions, remote services, or data collection without a clear feature need.

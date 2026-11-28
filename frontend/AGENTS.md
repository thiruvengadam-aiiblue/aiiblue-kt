# AiiKT — AGENTS.md

These instructions apply to the entire application, including all existing and new files.

**Goal:** Build a premium, modern, production-quality application that is reliable, secure, maintainable, accessible, and performant.

**Design goal:** A polished, professional SaaS experience with excellent UI/UX. Avoid generic AI-generated designs and visually basic interfaces.

**Execution priority:** Fast implementation without sacrificing quality or reliability.

---

# 1. Core Principles

- Follow KISS and YAGNI.
- Prioritize correctness, security, maintainability, accessibility, and performance.
- Prefer simple, practical solutions over unnecessary abstractions.
- Reuse existing components, hooks, utilities, and dependencies.
- Follow established project conventions.
- Avoid duplicate functionality and unnecessary dependencies.
- Do not refactor unrelated code.
- Make the smallest complete change that solves the requirement.
- Do not introduce outdated or deprecated patterns.
- Deliver complete implementations rather than superficial placeholders.

# 2. React 19 & TypeScript

### React

- Follow modern React 19 conventions.
- Use function components.
- Do not use `React.FC`, `React.FunctionComponent`, or `React.Fragment`.
- Prefer shorthand fragments `<>...</>`.
- Do not explicitly annotate component return types with `JSX.Element`.
- Import `ReactNode` as a type when needed; do not use `React.ReactNode`.
- Use Server Components by default.
- Add `"use client"` only when client-side functionality requires it.
- Keep client components as small as practical.
- Avoid unnecessary effects, memoization, and state.
- Never mutate props or state directly.
- Use stable keys when rendering collections.

### TypeScript

- Maintain strict TypeScript.
- Never use `any`.
- Prefer `type` for props and application types.
- Avoid empty interfaces and unnecessary type assertions.
- Prefer type inference when appropriate.
- Use `unknown` for uncertain external values and narrow types safely.
- Type API responses and application data properly.
- Never suppress TypeScript errors just to make compilation pass.

# 3. Next.js App Router

- Follow Next.js App Router conventions.
- Use Server Components by default.
- Use `next/link` for internal navigation.
- Use `next/image` where appropriate.
- Use the Metadata API for SEO.
- Use route-level `loading.tsx`, `error.tsx`, and `not-found.tsx` where appropriate.
- Keep layouts focused on shared layout responsibilities.
- Keep global providers centralized.
- Use route groups to organize related routes without changing URLs.
- Keep secrets and server-only logic out of client components.
- Follow Next.js caching, rendering, and data-fetching conventions.
- Implement appropriate metadata, canonical URLs, sitemap, and robots configuration.
- Keep PWA functionality aligned with the existing application architecture.

# 4. Project Architecture & Code Organization

- Keep the existing `app/` source structure and `@/*` alias.
- Organize application code by feature or module where appropriate.
- Keep shared UI components, layouts, providers, hooks, utilities, types, and API logic in their established locations.
- Keep components focused on one responsibility.
- Separate UI, business logic, and data-access responsibilities when useful.
- Avoid unnecessary files, folders, and abstraction layers.
- Use clear, consistent naming.
- Keep imports organized and use existing path aliases.
- Do not move or rename existing files without a clear reason.
- Maintain clear boundaries between frontend and backend responsibilities.
- Prefer reusable solutions for functionality shared across modules.
- Avoid creating abstractions for one-time requirements without a clear benefit.

# 5. Tailwind CSS & UI/UX Design

**Design goal: Premium, modern, polished SaaS product — never generic, outdated, or visually basic.**

### Visual Design

- Create visually rich, professional interfaces with strong visual hierarchy and consistent design language.
- Use thoughtful layouts, typography, spacing, proportions, colors, borders, surfaces, and depth.
- Avoid overly simple layouts, generic dashboard templates, excessive whitespace, and repetitive card grids.
- Avoid generic AI aesthetics, including excessive gradients, glowing effects, neon colors, and unnecessary decorative elements.
- Use subtle shadows, layered surfaces, separators, and refined visual details where appropriate.
- Maintain a consistent design system across the application.
- Design both light and dark themes with equal attention to detail.
- Ensure every page feels intentional, polished, and consistent with the rest of the application.
- Use realistic content and meaningful empty states instead of unfinished placeholders.

### Reusable UI

- Build reusable, composable UI components for recurring patterns.
- Maintain consistent Button, Input, Select, Dialog, Dropdown, Tooltip, Tabs, Toast, Skeleton, and other shared UI components.
- Support variants, sizes, states, and custom class composition where appropriate.
- Avoid duplicating UI logic or creating one-off components for existing shared patterns.
- Keep components flexible without making their APIs unnecessarily complex.
- Use Lucide icons consistently with appropriate sizing and alignment.
- Prefer shared design tokens over hardcoded, inconsistent visual values.

### Styling & Responsiveness

- Use Tailwind CSS v4 and existing semantic design tokens.
- Use `cn()` for conditional and composed Tailwind classes.
- Do not introduce duplicate styling systems or class-merging utilities.
- Do not manually concatenate conditional Tailwind classes.
- Keep static class strings simple; do not wrap them unnecessarily in `cn()`.
- Prefer standard Tailwind utilities over arbitrary values when equivalent utilities exist.
- Maintain consistent spacing, typography, radii, borders, and component dimensions.
- Provide polished hover, focus, active, disabled, loading, and selected states.
- Ensure responsive behavior across mobile, tablet, laptop, and desktop.
- Avoid horizontal overflow and broken layouts at smaller screen sizes.
- Make navigation, sidebars, dialogs, tables, and forms work naturally on mobile.

# 6. Components, State & Data Fetching

### Components

- Build reusable components when functionality or UI is genuinely shared.
- Keep component APIs simple and predictable.
- Support custom `className` where appropriate.
- Use semantic HTML and accessible interactive elements.
- Keep forms and validation consistent.
- Separate complex UI into focused components without excessive fragmentation.
- Ensure shared components handle their expected interaction states.

### State Management

- Prefer local React state for component-level state.
- Use TanStack Query for server state.
- Use existing shared state solutions when cross-component state genuinely requires them.
- Avoid duplicating server data in local state.
- Handle loading, error, empty, and success states.
- Keep state ownership clear and predictable.

### API & Data

- Reuse the existing API client and request configuration.
- Keep API calls outside presentation components where appropriate.
- Handle errors consistently.
- Validate external data at application boundaries.
- Avoid unnecessary network requests and duplicate fetching.
- Use proper query keys, invalidation, and caching with TanStack Query.
- Avoid exposing sensitive data in client-side state or responses.

# 7. Performance, Animation & Accessibility

### Animation & Transitions

- Use the existing Framer Motion LazyMotion setup for animations.
- Prefer `m` components instead of `motion` components.
- Reuse existing animation providers, variants, and utilities.
- Create subtle, smooth, purposeful animations for page transitions, dialogs, dropdowns, sidebars, navigation, tabs, lists, and interactive elements.
- Use consistent transition timing, easing, and motion behavior throughout the application.
- Prefer opacity, transform, and layout animations over expensive properties.
- Use `AnimatePresence` where exit animations improve the experience.
- Use staggered animations selectively for meaningful content entrances.
- Provide polished micro-interactions for buttons, menus, controls, and interactive elements.
- Avoid excessive animation, distracting movement, and unnecessary delays.
- Respect `prefers-reduced-motion`.
- Do not create duplicate animation providers or animation systems.
- Keep animations performant and avoid unnecessary layout recalculations.
- Do not add animation to every element just for decoration.

### Performance

- Avoid unnecessary re-renders and expensive computations.
- Use lazy loading and dynamic imports when they provide a real benefit.
- Optimize images, fonts, and bundle size.
- Avoid unnecessary dependencies and heavy client-side code.
- Keep animation libraries and client components lightweight.
- Avoid blocking rendering with unnecessary scripts.
- Use appropriate loading strategies and prevent layout shifts.
- Keep PWA functionality lightweight and never cache private or sensitive application data.

### Accessibility

- Follow WCAG 2.2 AA principles.
- Use semantic HTML and accessible interactive elements.
- Support keyboard navigation and visible focus states.
- Provide accessible labels for inputs and controls.
- Maintain sufficient color contrast.
- Use appropriate ARIA attributes only when necessary.
- Ensure dialogs, menus, and navigation support keyboard and assistive technologies.
- Ensure animations do not interfere with accessibility or usability.

# 8. Security & Error Handling

- Never expose secrets, API keys, or private environment variables to the client.
- Use environment variables for configuration.
- Validate and sanitize untrusted input.
- Never trust client-side authorization.
- Handle authentication and authorization on the server.
- Prevent unsafe rendering of user-generated HTML.
- Handle API failures and unexpected errors gracefully.
- Avoid exposing stack traces or sensitive details in production.
- Use meaningful error messages and appropriate logging.
- Never log passwords, tokens, or sensitive user data.
- Follow secure defaults for cookies, requests, and external resources.
- Ensure errors have appropriate recovery actions where possible.
- Provide useful loading, empty, and error experiences rather than blank screens.

# 9. Testing & Code Quality

- Follow the existing testing setup.
- Write tests for important business logic and critical user interactions.
- Test meaningful component behavior rather than implementation details.
- Avoid unnecessary tests for trivial static components.
- Use existing linting and formatting tools.
- Keep TypeScript, lint, and build checks clean.
- Fix issues introduced by your changes.
- Do not ignore or hide existing errors.
- Do not modify unrelated configurations just to make checks pass.
- Verify important user flows after significant changes.
- Do not claim tests or checks passed unless they were actually executed successfully.

# 10. Execution Efficiency & Reliability

- Inspect only files relevant to the requested task.
- Avoid repeatedly scanning the entire repository.
- Understand existing implementations before changing them.
- Reuse working code instead of rebuilding it.
- Make focused changes and avoid unrelated refactoring.
- Do not install packages unless genuinely necessary.
- Do not ask routine questions when reasonable decisions are possible.
- Ask only when missing information materially affects implementation.
- Make reasonable technical and design decisions independently.
- Run targeted checks first.
- Run a full production build when changes affect integration, routing, configuration, or compilation.
- Do not repeat checks unnecessarily when relevant files have not changed.
- Do not spend time fixing unrelated pre-existing errors unless requested.
- Never sacrifice correctness, security, accessibility, or visual quality for speed.
- Keep final reports concise:
  - What changed.
  - What was verified.
  - Any remaining issues.

---

## Final Priority

When instructions conflict, follow this priority:

1. Correctness and security.
2. Existing project architecture and conventions.
3. Maintainability and simplicity.
4. Visual quality and user experience.
5. Accessibility.
6. Performance.
7. Development speed.

**Deliver complete, polished, reliable implementations. Build interfaces that feel like professionally designed SaaS products, not generic templates. Avoid overengineering and unnecessary work.**

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

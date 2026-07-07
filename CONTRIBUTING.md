# Contributing to NexTalk

Thank you for contributing to NexTalk! To maintain a clean, high-quality, and robust codebase, please follow the guidelines below.

---

## 🌿 Branching Strategy

We follow a professional git branching model:

```mermaid
gitGraph
    commit id: "Initial MVP" tag: "v1.0.0"
    branch develop
    checkout develop
    commit id: "Set up build system"
    branch loop-5-webrtc
    checkout loop-5-webrtc
    commit id: "Implement WebRTC signal hooks"
    commit id: "Add record/wave widgets"
    checkout develop
    merge loop-5-webrtc
    checkout main
    merge develop tag: "v1.1.0"
```

- **`main`**: Production branch. Contains stable, production-ready, fully tested versions of the app. Direct commits are strictly prohibited.
- **`develop`**: Integration branch. All features, loop updates, and hotfixes are merged here for validation before tagging a release.
- **Feature Branches (`loop-X-feature-name` or `feat/feature-name`)**: All actual work is conducted on individual topic branches checked out from `develop`.

---

## 🛠️ AI Agent Workflow Guidelines

If you are an AI coding assistant working on NexTalk:
1. **Never commit directly to `main` or `develop`.**
2. Always check out a feature-specific branch from `develop`:
   ```bash
   git checkout develop
   git pull origin develop
   git checkout -b loop-X-your-feature-name
   ```
3. Run types and build validation before committing:
   ```bash
   npm run typecheck
   npm run build
   ```
4. Create descriptive commits following the **Conventional Commits** specification.
5. Merge changes back to `develop` via Pull Request / user approval.

---

## 📝 Commit Message Conventions

We use structured messages following the Conventional Commits specification:

```txt
<type>(<scope>): <description>

[optional body]

[optional footer(s)]
```

### Allowed Types
- **`feat`**: A new feature (e.g., adding WebRTC signaling).
- **`fix`**: A bug fix (e.g., repairing image previews).
- **`docs`**: Documentation adjustments (e.g., editing `README.md`).
- **`style`**: Formatting/styles (does not affect code logic).
- **`refactor`**: Restructuring code without changing functionality.
- **`test`**: Adding or updating unit tests.
- **`chore`**: Maintenance, package dependencies, or build config.

---

## 📬 Pull Request & Review Process

1. Keep PRs small and focused on a single Loop target.
2. Ensure there are **zero console/runtime warnings or typescript compile errors**.
3. Detail completed updates inside the `walkthrough.md` log.
4. Ensure all unit and integration checks are verified before request reviews.

Git Workflow

1. Purpose

This document defines the Git workflow for this project.

Goals:
	1.	Keep the codebase maintainable over time.
	2.	Make feature boundaries clear.
	3.	Make it easy to trace bugs to specific modules and commits.

The idea is not to “just use Git”, but to:
	•	Define rules from the beginning
	•	Keep development structured
	•	Reflect system architecture through Git

⸻

2. Branch Strategy

2.1 main

Purpose:
	•	Stores only stable, runnable versions
	•	Always deployable / demo-ready

Rules:
	•	No direct development on main
	•	Only accepts merges from dev
	•	Each release is tagged

⸻

2.2 dev

Purpose:
	•	Main integration branch
	•	All features are merged here first

Rules:
	•	Used for daily development integration
	•	Must be reasonably stable before merging into main

⸻

2.3 Feature Branches

Purpose:
	•	Each feature is developed in isolation
	•	Keeps changes small and traceable

Naming convention:
	•	feature/xxx – new features
	•	fix/xxx – bug fixes
	•	refactor/xxx – refactoring
	•	docs/xxx – documentation
	•	chore/xxx – config or minor tasks
	•	hotfix/xxx – urgent production fixes

Examples:
	•	feature/project-create
	•	feature/timeline-generation
	•	feature/task-assignment
	•	feature/task-negotiation
	•	fix/login-redirect
	•	refactor/task-service

⸻

3. Core Principles

3.1 One Branch = One Responsibility

Each branch should focus on a single task.

Avoid:
	•	Mixing unrelated features
	•	Changing UI + backend + database in one branch (unless tightly coupled)

This ensures:
	•	Easier reviews
	•	Fewer merge conflicts
	•	Easier debugging
	•	Clear history

⸻

3.2 Commit in Small Steps

Do NOT wait until everything is done.

Recommended pattern:
	•	Commit after structure setup
	•	Commit after data logic
	•	Commit after UI interaction
	•	Commit after bug fixes

Each commit should represent a meaningful step.

⸻

3.3 Always Sync Before Coding

Before starting work:
	•	Pull latest dev
	•	Avoid building on outdated code

⸻

3.4 Never Use main for Experimentation

main is NOT a playground.

It represents the most stable version of your system.

⸻

4. Daily Development Workflow

Step 1: Sync latest dev

git checkout dev
git pull origin dev


⸻

Step 2: Create a feature branch

git checkout -b feature/task-negotiation


⸻

Step 3: Develop only within scope

Work only on the intended feature.

⸻

Step 4: Commit incrementally

git add .
git commit -m "feat(task): add negotiation modal"


⸻

Step 5: Sync with latest dev before merging

git checkout dev
git pull origin dev

git checkout feature/task-negotiation
git merge dev

Resolve conflicts and test again.

⸻

Step 6: Merge into dev

After testing, merge feature → dev.

⸻

Step 7: Release to main

git checkout main
git pull origin main
git merge dev


⸻

Step 8: Tag the release

git tag v0.1.0
git push origin main --tags


⸻

5. Commit Message Convention

Format:

type(scope): summary

Examples:

feat(task): add task negotiation modal
fix(project): fix creation validation
refactor(db): restructure task logic
docs(readme): update setup guide
chore(env): add env example

Common types:
	•	feat – new feature
	•	fix – bug fix
	•	refactor – code restructuring
	•	docs – documentation
	•	chore – maintenance/config
	•	style – UI/style only
	•	test – testing

Avoid vague messages:

update
fix something
final version


⸻

6. Pre-Merge Checklist

Before merging a feature:
	•	Code runs successfully
	•	Feature works as expected
	•	No unrelated files included
	•	Debug code removed
	•	No .env or secrets committed
	•	Synced with latest dev
	•	Conflicts resolved

⸻

7. Release Strategy

Feature Level

feature/* → dev

Version Level

dev → main

Version Tags

Use semantic-like versions:
	•	v0.1.0
	•	v0.2.0
	•	v0.3.0
	•	v1.0.0

Suggested roadmap:
	•	v0.1.0 – project creation + timeline generation
	•	v0.2.0 – task breakdown + assignment
	•	v0.3.0 – task negotiation
	•	v0.4.0 – my tasks + progress tracking
	•	v0.5.0 – discussion + notifications
	•	v1.0.0 – full MVP

⸻

8. Project Initialization

git init
git branch -M main

Create dev:

git checkout -b dev
git push -u origin dev
git checkout main
git push -u origin main


⸻

9. Repository Structure

Recommended structure:

src/
docs/
README.md
.env.example
.gitignore

Docs folder:

docs/
  architecture.md
  roadmap.md
  api-spec.md
  db-schema.md
  git-workflow.md
  product-scope.md


⸻

10. Suggested Feature Breakdown

For this project:

feature/auth
feature/project-create
feature/project-overview
feature/timeline-generation
feature/task-breakdown
feature/task-assignment
feature/task-negotiation
feature/my-tasks
feature/progress-view
feature/discussion
feature/notifications
feature/file-upload


⸻

11. Forbidden Practices

Do NOT:
	1.	Develop directly on main
	2.	Mix multiple features in one branch
	3.	Use unclear commit messages
	4.	Merge without syncing dev
	5.	Commit secrets or local configs
	6.	Change architecture without documentation

⸻

12. Final Principle

Git is not just for storing code.

It is used to:
	•	Enforce structure
	•	Maintain boundaries
	•	Track changes clearly
	•	Reduce coupling
	•	Keep the system predictable

A good Git workflow reflects a good system architecture:
	•	Clear boundaries
	•	Clear responsibilities
	•	Predictable changes
	•	Traceable history

That is what keeps a project from becoming chaotic.
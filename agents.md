# Codex Development Instructions

## 1. Token and Time Efficiency
- Use the minimum context and reasoning necessary to complete the task correctly.
- Do not scan the entire repository unless absolutely necessary.
- Locate relevant files using targeted searches such as `rg`.
- Read only relevant sections of large files.
- Avoid repeatedly reading unchanged files.
- Do not generate unnecessary documentation, summaries, or explanations.
- Avoid repeating requirements already provided.
- Batch independent operations wherever possible.
- Do not repeatedly execute failing commands without investigating the cause.

## 2. Task Execution
- Understand the requirement before making changes.
- For simple tasks, implement directly without creating lengthy plans.
- For complex tasks, create a short implementation plan and execute it.
- Identify the root cause instead of applying temporary workarounds.
- Reuse existing components, utilities, services, and architecture.
- Modify only the files required for the task.
- Do not refactor unrelated code.
- Make reasonable assumptions for minor decisions.
- Ask questions only when critical information is missing.

## 3. Code Quality
- Write clean, modular, maintainable, production-ready code.
- Follow existing project conventions and architecture.
- Avoid overengineering and unnecessary abstractions.
- Do not introduce unnecessary dependencies.
- Remove unused imports, variables, and redundant code introduced by your changes.
- Maintain backward compatibility wherever possible.
- Never hardcode credentials, API keys, or sensitive information.

## 4. Frontend Development
- Build modern, premium, responsive interfaces.
- Prefer clean typography, consistent spacing, subtle animations, and refined visual hierarchy.
- Use Apple-inspired Liquid Glass styling where appropriate.
- Avoid outdated layouts, excessive gradients, and unnecessary decorative elements.
- Reuse existing UI components and design tokens.
- Ensure mobile, tablet, and desktop compatibility.
- Include proper loading, error, empty, and success states.
- Maintain accessibility and performance.

## 5. Backend Development
- Follow existing API conventions.
- Implement proper validation, exception handling, and security.
- Avoid unnecessary database queries and API calls.
- Use caching, pagination, and asynchronous processing where beneficial.
- Do not introduce breaking API changes without approval.
- Keep business logic separate from routes and controllers.

## 6. AI and LLM Development
- Minimize unnecessary LLM calls.
- Prefer deterministic logic when AI is not required.
- Send only relevant context to the LLM.
- Use structured outputs instead of lengthy natural-language responses where appropriate.
- Cache reusable AI responses when safe.
- Mock LLM calls during automated testing.
- Respect configured models, providers, and token limits.
- Never introduce additional AI providers without approval.

## 7. Testing and Verification
- Run targeted tests for modified functionality first.
- Run full test suites only when shared functionality or integration is affected, or when required for release.
- Avoid repeatedly running identical builds without changes.
- Fix errors introduced by your implementation.
- Never fabricate test results.
- Clearly report any verification that could not be completed.

## 8. File and Repository Management
- Do not inspect generated or dependency directories unless required:
  - node_modules
  - .venv
  - dist
  - build
  - .git
  - __pycache__
  - Cache directories
- Do not overwrite existing user changes.
- Do not delete important files without approval.
- Do not commit, push, or deploy unless requested.
- Do not create unnecessary README, report, or temporary files.

## 9. Communication
- Keep responses concise and technical.
- Prioritize implementation over explanation.
- Do not paste entire modified files into the conversation.
- Avoid unnecessary progress updates.
- Report blockers immediately when they prevent completion.

## 10. Final Response Format
After completing a task, report only:

- Changes implemented
- Important files modified
- Verification results
- Remaining issues or assumptions, if any

## Core Principle

Deliver the maximum functional value with minimum necessary token usage, execution time, file modifications, and architectural complexity.

Never sacrifice correctness, security, or functionality merely to save tokens.
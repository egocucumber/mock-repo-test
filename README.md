# mock-repo-test

Test repository for the refactoring analyzer. Contains intentional code smells across multiple languages.

| File | Language | Smell |
|---|---|---|
| `auth_service.py` | Python | Long parameter list (10 params), Deep nesting, Commented-out code, Empty catch block |
| `data_processor.js` | JavaScript | Deep nesting (6 levels), Magic numbers |
| `report_generator.py` | Python | God function (80+ lines, high complexity), Long parameter list |
| `api_client.ts` | TypeScript | Commented-out code |
| `user_manager.go` | Go | Dead code (`_syncLegacyRoles`, `_buildAuditEntry` — private, never called externally) |

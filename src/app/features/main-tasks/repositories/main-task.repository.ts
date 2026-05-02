// src/app/features/main-tasks/repositories/main-task.repository.ts
//
// ─────────────────────────────────────────────────────────────────────────────
// DEPRECATED — DO NOT USE THIS FILE
// ─────────────────────────────────────────────────────────────────────────────
//
// This repository has been fully superseded by MainTaskService which extends
// BaseRepository<MainTask> directly and adds getMyTasks(), assign(), and
// updateStatus() on top of the standard CRUD methods.
//
// Migration:
//   BEFORE: inject(MainTaskRepository)
//   AFTER:  inject(MainTaskService)
//
// All injection tokens are identical — just update the import path.
//
// This file is kept to avoid breaking the existing file structure listing.
// It will be removed in the next cleanup sprint.
// ─────────────────────────────────────────────────────────────────────────────

export { MainTaskService as MainTaskRepository } from '../services/main-task.service';
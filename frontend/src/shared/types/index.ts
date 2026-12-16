/**
 * Cross-cutting types only.
 *
 * Feature-owned types live in `@/features/<module>/types` and must NOT be
 * re-exported here — shared code may not depend on a feature.
 */
export * from './auth';
export * from './catalogs';
export * from './crm';
export * from './domain';
export * from './eta';
export * from './navigation';
export * from './subscriptions';

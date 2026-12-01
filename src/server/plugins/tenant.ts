import type { Schema, Query, Aggregate } from "mongoose";

/**
 * Tenant isolation guard.
 *
 * Every school-scoped model registers this plugin. Any read/update/delete query
 * that does NOT filter by `schoolId` throws, so a forgotten filter in a service
 * fails loudly in development instead of leaking another school's data.
 *
 * Cross-tenant system jobs (the notification worker, platform statistics) must
 * opt out explicitly with `.setOptions({ crossTenant: true })` /
 * `aggregate().option({ crossTenant: true })`.
 */
const QUERY_OPS = [
  "find",
  "findOne",
  "countDocuments",
  "updateOne",
  "updateMany",
  "deleteOne",
  "deleteMany",
  "findOneAndUpdate",
  "findOneAndDelete",
  "replaceOne",
  "distinct",
] as const;

export class TenantIsolationError extends Error {
  constructor(model: string, op: string) {
    super(`Tenant isolation: ${model}.${op}() executed without a schoolId filter`);
    this.name = "TenantIsolationError";
  }
}

function hasSchoolFilter(filter: Record<string, unknown> | undefined): boolean {
  if (!filter) return false;
  if (filter.schoolId !== undefined && filter.schoolId !== null) return true;
  // Allow `$and: [{ schoolId }, ...]`
  const and = filter.$and as Record<string, unknown>[] | undefined;
  return Array.isArray(and) && and.some((f) => hasSchoolFilter(f));
}

export function tenantPlugin(schema: Schema) {
  for (const op of QUERY_OPS) {
    schema.pre(op, function (this: Query<unknown, unknown>) {
      const opts = this.getOptions() as { crossTenant?: boolean };
      if (opts.crossTenant) return;
      if (!hasSchoolFilter(this.getFilter())) {
        throw new TenantIsolationError(this.model.modelName, op);
      }
    });
  }

  schema.pre("aggregate", function (this: Aggregate<unknown>) {
    const opts = this.options as { crossTenant?: boolean };
    if (opts?.crossTenant) return;
    const first = this.pipeline()[0] as { $match?: Record<string, unknown> } | undefined;
    if (!first?.$match || !hasSchoolFilter(first.$match)) {
      throw new TenantIsolationError("aggregate", "pipeline[0].$match");
    }
  });
}

import mongoose, { type InferSchemaType, type Model, type Schema } from "mongoose";

/** Re-uses compiled models across hot reloads in development. */
export function defineModel<TSchema extends Schema>(name: string, schema: TSchema) {
  return (mongoose.models[name] ?? mongoose.model(name, schema)) as Model<InferSchemaType<TSchema>>;
}

export const { ObjectId } = mongoose.Schema.Types;

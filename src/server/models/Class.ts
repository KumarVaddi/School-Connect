import { Schema } from "mongoose";
import { defineModel, ObjectId } from "./_define";
import { tenantPlugin } from "../plugins/tenant";

const ClassSchema = new Schema(
  {
    schoolId: { type: ObjectId, ref: "School", required: true },
    name: { type: String, required: true, trim: true, maxlength: 40 }, // "Nursery", "1st Class"
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
ClassSchema.index({ schoolId: 1, name: 1 }, { unique: true });
ClassSchema.index({ schoolId: 1, displayOrder: 1 });
ClassSchema.plugin(tenantPlugin);

export const SchoolClass = defineModel("Class", ClassSchema);

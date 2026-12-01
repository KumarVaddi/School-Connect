import { Schema } from "mongoose";
import { defineModel, ObjectId } from "./_define";
import { tenantPlugin } from "../plugins/tenant";

const AcademicYearSchema = new Schema(
  {
    schoolId: { type: ObjectId, ref: "School", required: true },
    name: { type: String, required: true, trim: true, match: /^\d{4}-\d{4}$/ },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isCurrent: { type: Boolean, default: false },
  },
  { timestamps: true },
);
AcademicYearSchema.index({ schoolId: 1, name: 1 }, { unique: true });
AcademicYearSchema.plugin(tenantPlugin);

export const AcademicYear = defineModel("AcademicYear", AcademicYearSchema);

import { Schema } from "mongoose";
import { ObjectId } from "./_define";

export const WORK_TYPES = ["homework", "classwork"] as const;

export const AttachmentSchema = new Schema(
  {
    key: { type: String, required: true }, // storage key: <schoolId>/<uuid>.<ext>
    name: { type: String, required: true, maxlength: 200 },
    size: { type: Number, required: true },
    mimeType: { type: String, required: true },
  },
  { _id: true },
);

/**
 * One subject line inside a DailyAssignment, e.g.
 * { subjectName: "English", workType: "homework", description: "Write A to Z, 2 times" }.
 *
 * Embedded in DailyAssignment rather than a separate collection: it is always
 * read and written with its parent, which keeps "publish" a single atomic update.
 */
export const AssignmentSubjectSchema = new Schema(
  {
    subjectId: { type: ObjectId, ref: "Subject", required: true },
    subjectName: { type: String, required: true }, // denormalised for history/messages
    workType: { type: String, enum: WORK_TYPES, default: "homework" },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    attachments: { type: [AttachmentSchema], default: [] },
  },
  { _id: true },
);

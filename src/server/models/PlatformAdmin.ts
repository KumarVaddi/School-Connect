import { Schema } from "mongoose";
import { defineModel } from "./_define";

const PlatformAdminSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true, unique: true },
    passwordHash: { type: String, required: true, select: false },
    isActive: { type: Boolean, default: true },
    lastLoginAt: Date,
  },
  { timestamps: true },
);

export const PlatformAdmin = defineModel("PlatformAdmin", PlatformAdminSchema);

export type Role = "super_admin" | "school_admin" | "teacher";

export interface Me {
  id: string;
  name: string;
  role: Role;
  teacherId?: string | null;
  school: { id: string; name: string; code: string; hasLogo: boolean } | null;
}

export interface SectionLite {
  _id: string;
  name: string;
  studentCount?: number;
}
export interface ClassLite {
  _id: string;
  name: string;
  isActive?: boolean;
  sections: SectionLite[];
}
export interface SubjectLite {
  _id: string;
  name: string;
}

export interface Lookups {
  role: Role;
  today: string;
  currentYear: { _id: string; name: string } | null;
  classes: ClassLite[];
  subjects: SubjectLite[];
  teacherScope: Array<{ classId: string; sectionId: string; subjectId: string | null }> | null;
  channels: { sms: boolean; whatsapp: boolean };
  providers: { mode: "mock" | "live"; sms: { configured: boolean }; whatsapp: { configured: boolean } };
}

export interface Attachment {
  key: string;
  name: string;
  size: number;
  mimeType: string;
}

export interface DailyWork {
  _id: string;
  date: string;
  classId: string;
  className?: string;
  sectionIds: string[];
  sectionNames?: string[];
  title?: string;
  subjects: Array<{ _id?: string; subjectId: string; subjectName: string; workType: "homework" | "classwork"; description: string; attachments: Attachment[] }>;
  attachments: Attachment[];
  channels: Array<"sms" | "whatsapp">;
  status: "draft" | "published";
  createdBy: string;
  createdByName?: string;
  publishedAt?: string;
  createdAt: string;
  notificationSummary?: Record<string, number>;
  canEdit?: boolean;
}

export interface NotificationRow {
  _id: string;
  createdAt: string;
  workDate?: string;
  studentName: string;
  guardianName?: string;
  className?: string;
  sectionName?: string;
  channel: "sms" | "whatsapp";
  recipient?: string;
  status: string;
  skipReason?: string;
  failureReason?: string;
  attempts: number;
  sentAt?: string;
  deliveredAt?: string;
  body?: string;
  dailyAssignmentId?: string;
}

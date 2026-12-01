"use client";

import { Select } from "@/components/ui";
import type { ClassLite, SubjectLite } from "@/lib/types";

/** Class -> Section (-> Subject) cascading selects used by several screens. */
export function ClassSectionFilters({
  classes,
  subjects,
  classId,
  sectionId,
  subjectId,
  onChange,
  className = "w-40",
}: {
  classes: ClassLite[];
  subjects?: SubjectLite[];
  classId: string;
  sectionId: string;
  subjectId?: string;
  onChange: (v: { classId: string; sectionId: string; subjectId?: string }) => void;
  className?: string;
}) {
  const cls = classes.find((c) => c._id === classId);
  return (
    <>
      <Select className={className} value={classId} onChange={(e) => onChange({ classId: e.target.value, sectionId: "", subjectId })} aria-label="Class">
        <option value="">All classes</option>
        {classes.map((c) => (
          <option key={c._id} value={c._id}>
            {c.name}
          </option>
        ))}
      </Select>
      <Select className={className} value={sectionId} disabled={!cls} onChange={(e) => onChange({ classId, sectionId: e.target.value, subjectId })} aria-label="Section">
        <option value="">All sections</option>
        {cls?.sections.map((s) => (
          <option key={s._id} value={s._id}>
            Section {s.name}
          </option>
        ))}
      </Select>
      {subjects && (
        <Select className={className} value={subjectId ?? ""} onChange={(e) => onChange({ classId, sectionId, subjectId: e.target.value })} aria-label="Subject">
          <option value="">All subjects</option>
          {subjects.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name}
            </option>
          ))}
        </Select>
      )}
    </>
  );
}

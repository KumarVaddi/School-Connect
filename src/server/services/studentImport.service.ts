import ExcelJS from "exceljs";
import { ZodError } from "zod";
import { SchoolClass, Section, Student } from "../models";
import { badRequest } from "../http/errors";
import { audit } from "./audit.service";
import { createStudent, createStudentSchema } from "./student.service";
import { getClassTeacherSections } from "./teacher.service";
import type { SchoolAuthContext } from "../http/handler";

export const IMPORT_COLUMNS = [
  { key: "admissionNo", header: "Admission No*", width: 16 },
  { key: "rollNo", header: "Roll No", width: 10 },
  { key: "name", header: "Student Name*", width: 26 },
  { key: "className", header: "Class*", width: 14 },
  { key: "sectionName", header: "Section*", width: 10 },
  { key: "dateOfBirth", header: "Date of Birth (DD-MM-YYYY)", width: 24 },
  { key: "gender", header: "Gender (male/female/other)", width: 22 },
  { key: "parentName", header: "Parent Name*", width: 24 },
  { key: "relation", header: "Relation (father/mother/guardian)", width: 28 },
  { key: "parentMobile", header: "Parent Mobile*", width: 16 },
  { key: "alternateMobile", header: "Alternate Mobile", width: 16 },
  { key: "email", header: "Email", width: 24 },
  { key: "address", header: "Address", width: 30 },
  { key: "consent", header: "Consent to SMS/WhatsApp (yes/no)", width: 30 },
] as const;

export async function buildImportTemplate(auth: SchoolAuthContext): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Students");
  ws.columns = IMPORT_COLUMNS.map((c) => ({ header: c.header, key: c.key, width: c.width }));
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0E7FF" } };
  ws.addRow({
    admissionNo: "ADM1001",
    rollNo: "1",
    name: "Ravi Kumar",
    className: "1st Class",
    sectionName: "A",
    dateOfBirth: "15-06-2019",
    gender: "male",
    parentName: "Suresh Kumar",
    relation: "father",
    parentMobile: "9876543210",
    alternateMobile: "",
    email: "",
    address: "Hyderabad",
    consent: "yes",
  });
  ws.views = [{ state: "frozen", ySplit: 1 }];

  const own = auth.role === "teacher" ? await getClassTeacherSections(auth) : null;
  const classes = await SchoolClass.find({ schoolId: auth.schoolOid, ...(own ? { _id: { $in: own.map((s) => s.classId) } } : {}) })
    .sort({ displayOrder: 1 })
    .lean();
  const sections = own ?? (await Section.find({ schoolId: auth.schoolOid }).lean());
  const ref = wb.addWorksheet("Classes & Sections");
  ref.columns = [
    { header: "Class", key: "c", width: 18 },
    { header: "Sections", key: "s", width: 30 },
  ];
  ref.getRow(1).font = { bold: true };
  for (const c of classes) {
    ref.addRow({ c: c.name, s: sections.filter((s) => String(s.classId) === String(c._id)).map((s) => s.name).join(", ") });
  }
  return Buffer.from(await wb.xlsx.writeBuffer());
}

function cellText(v: ExcelJS.CellValue): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) {
    const d = String(v.getUTCDate()).padStart(2, "0");
    const m = String(v.getUTCMonth() + 1).padStart(2, "0");
    return `${d}-${m}-${v.getUTCFullYear()}`;
  }
  if (typeof v === "object") {
    if ("text" in v) return String(v.text);
    if ("richText" in v) return v.richText.map((r) => r.text).join("");
    if ("result" in v) return String(v.result ?? "");
  }
  return String(v).trim();
}

function parseDob(s: string): string | undefined {
  if (!s) return undefined;
  const m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  return "invalid";
}

export interface ImportResult {
  totalRows: number;
  created: number;
  errors: Array<{ row: number; message: string }>;
  dryRun: boolean;
}

/** Validates every row first; rows with errors are reported, valid rows imported (unless dryRun). */
export async function importStudents(auth: SchoolAuthContext, file: File, dryRun: boolean): Promise<ImportResult> {
  if (file.size > 5 * 1024 * 1024) throw badRequest("Excel file is too large (max 5 MB)");
  if (!file.name.toLowerCase().endsWith(".xlsx")) throw badRequest("Please upload an .xlsx file (use the template)");
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(Buffer.from(await file.arrayBuffer()) as unknown as ArrayBuffer);
  } catch {
    throw badRequest("Could not read the Excel file");
  }
  const ws = wb.worksheets[0];
  if (!ws) throw badRequest("The Excel file has no sheets");

  // Map headers by their position so column order doesn't matter.
  const headerRow = ws.getRow(1);
  const colIndex: Record<string, number> = {};
  headerRow.eachCell((cell, col) => {
    const h = cellText(cell.value).toLowerCase();
    const match = IMPORT_COLUMNS.find((c) => c.header.toLowerCase().replace(/\*/g, "").split(" (")[0] === h.replace(/\*/g, "").split(" (")[0]);
    if (match) colIndex[match.key] = col;
  });
  for (const req of ["admissionNo", "name", "className", "sectionName", "parentName", "parentMobile"]) {
    if (!colIndex[req]) throw badRequest(`Missing column: ${IMPORT_COLUMNS.find((c) => c.key === req)!.header}`);
  }

  const classes = await SchoolClass.find({ schoolId: auth.schoolOid }).lean();
  const sections = await Section.find({ schoolId: auth.schoolOid }).lean();
  const ownSections = auth.role === "teacher" ? new Set((await getClassTeacherSections(auth)).map((s) => String(s._id))) : null;
  const classByName = new Map(classes.map((c) => [c.name.toLowerCase().replace(/\s+/g, " "), c]));
  const existingAdm = new Set(
    (await Student.find({ schoolId: auth.schoolOid }).select("admissionNo").lean()).map((s) => s.admissionNo.toLowerCase()),
  );

  const errors: ImportResult["errors"] = [];
  const valid: Array<{ row: number; data: ReturnType<typeof createStudentSchema.parse> }> = [];
  const seenAdm = new Set<string>();
  const lastRow = Math.min(ws.actualRowCount, 5001);
  let totalRows = 0;

  for (let r = 2; r <= lastRow; r++) {
    const row = ws.getRow(r);
    const get = (k: string) => (colIndex[k] ? cellText(row.getCell(colIndex[k]).value) : "");
    if (IMPORT_COLUMNS.every((c) => !get(c.key))) continue;
    totalRows++;
    try {
      const admissionNo = get("admissionNo");
      if (existingAdm.has(admissionNo.toLowerCase())) throw new Error(`Admission No ${admissionNo} already exists`);
      if (seenAdm.has(admissionNo.toLowerCase())) throw new Error(`Admission No ${admissionNo} appears twice in the file`);
      const cls = classByName.get(get("className").toLowerCase().replace(/\s+/g, " "));
      if (!cls) throw new Error(`Class "${get("className")}" not found`);
      const sec = sections.find((s) => String(s.classId) === String(cls._id) && s.name === get("sectionName").toUpperCase());
      if (!sec) throw new Error(`Section "${get("sectionName")}" not found in ${cls.name}`);
      if (ownSections && !ownSections.has(String(sec._id))) throw new Error(`You are not the class teacher of ${cls.name} - ${sec.name}`);
      const dob = parseDob(get("dateOfBirth"));
      if (dob === "invalid") throw new Error("Date of birth must be DD-MM-YYYY");
      const consent = get("consent").toLowerCase();
      const relation = get("relation").toLowerCase() || "father";
      const data = createStudentSchema.parse({
        name: get("name"),
        admissionNo,
        rollNo: get("rollNo") || undefined,
        classId: String(cls._id),
        sectionId: String(sec._id),
        dateOfBirth: dob,
        gender: get("gender").toLowerCase() || undefined,
        address: get("address") || undefined,
        guardians: [
          {
            name: get("parentName"),
            relation: ["father", "mother", "guardian", "other"].includes(relation) ? relation : "guardian",
            phone: get("parentMobile"),
            alternatePhone: get("alternateMobile") || undefined,
            email: get("email") || undefined,
            isPrimary: true,
            preference: {
              consentStatus: ["yes", "y", "true", "1"].includes(consent) ? "granted" : "pending",
              consentSource: "bulk_import",
            },
          },
        ],
      });
      seenAdm.add(admissionNo.toLowerCase());
      valid.push({ row: r, data });
    } catch (e) {
      const msg = e instanceof ZodError ? e.issues.map((i) => `${i.path.join(".") || "row"}: ${i.message}`).join("; ") : (e as Error).message;
      errors.push({ row: r, message: msg });
    }
  }
  if (totalRows > 5000) throw badRequest("A maximum of 5000 students can be imported at once");

  let created = 0;
  if (!dryRun) {
    for (const v of valid) {
      try {
        await createStudent(auth, v.data, { silent: true });
        created++;
      } catch (e) {
        errors.push({ row: v.row, message: (e as Error).message });
      }
    }
    audit(auth, "student.bulk_import", { metadata: { file: file.name, totalRows, created, errors: errors.length } });
  }
  errors.sort((a, b) => a.row - b.row);
  return { totalRows, created: dryRun ? valid.length : created, errors, dryRun };
}

import { useEffect, useMemo, useState } from "react";
import { FileText, Search } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";
import { CLASS_NAME_OPTIONS, normalizeClassName } from "@/lib/attendanceHelpers";
import { getDownloadUrl } from "@/lib/upload";
import type { ClassSubjectConfig } from "@/lib/classSubjects";
import type { Result, ResultSubjectMark } from "@/lib/results";
import type { StudentRecord } from "@/lib/students";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  BilingualInput,
  BilingualTextarea,
  EmptyState,
  Field,
  FilePicker,
  FormCard,
  ItemCard,
  ModuleShell,
  shellCardClass,
} from "@/components/admin/AdminPagePrimitives";

type ResultFormMode = "manual" | "class" | "pdf";
type ResultExamType = "test" | "semester";

interface ClassMarkDraft {
  testMark: string;
  semesterMark: string;
}

const normalizeDigits = (value: string) =>
  value.replace(/[০-৯]/g, (digit) => String.fromCharCode(digit.charCodeAt(0) - 0x09e6 + 0x30));

const normalizeSearch = (value: string) => normalizeDigits(value).trim().toLowerCase();

const buildClassOptions = () => [...CLASS_NAME_OPTIONS];

const clampMark = (value: string, max: number) => {
  const next = Math.max(0, Number(value || 0));
  return Math.min(next, max);
};

const calculateGradeFromPercentage = (percentage: number) => {
  if (percentage >= 80) return { gpa: 5, grade: "A+" };
  if (percentage >= 70) return { gpa: 4, grade: "A" };
  if (percentage >= 60) return { gpa: 3.5, grade: "A-" };
  if (percentage >= 50) return { gpa: 3, grade: "B" };
  if (percentage >= 40) return { gpa: 2, grade: "C" };
  if (percentage >= 33) return { gpa: 1, grade: "D" };
  return { gpa: 0, grade: "F" };
};

const calculateGradeFromSubjects = (subjects: ResultSubjectMark[], obtainedMarks: number, totalMarks: number) => {
  const hasFailedSubject = subjects.some((subject) => {
    const subjectPercentage = subject.totalMaxMark > 0 ? (subject.totalMark / subject.totalMaxMark) * 100 : 0;
    return subjectPercentage < 33;
  });

  if (hasFailedSubject) {
    return { gpa: 0, grade: "F" };
  }

  const percentage = totalMarks > 0 ? (obtainedMarks / totalMarks) * 100 : 0;
  return calculateGradeFromPercentage(percentage);
};

const rankRows = <T extends { obtainedMarks: number; roll: number; studentName: string }>(items: T[]) => {
  const sorted = [...items].sort(
    (a, b) => b.obtainedMarks - a.obtainedMarks || a.roll - b.roll || a.studentName.localeCompare(b.studentName),
  );

  let lastMarks: number | null = null;
  let lastPosition = 0;

  return sorted.map((item, index) => {
    const position = lastMarks === item.obtainedMarks ? lastPosition : index + 1;
    lastMarks = item.obtainedMarks;
    lastPosition = position;
    return { ...item, position };
  });
};

export const ResultsManagerPage = ({
  items,
  students,
  classSubjectConfigs,
  onCreate,
  onCreateBatch,
  onDelete,
}: {
  items: Result[];
  students: StudentRecord[];
  classSubjectConfigs: ClassSubjectConfig[];
  onCreate: (payload: Omit<Result, "id" | "createdAt" | "pdfUrl">, file: File | null) => Promise<void>;
  onCreateBatch: (payloads: Array<Omit<Result, "id" | "createdAt" | "pdfUrl">>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) => {
  const { t } = useLanguage();
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [pdf, setPdf] = useState<File | null>(null);
  const [studentIdFocused, setStudentIdFocused] = useState(false);
  const [form, setForm] = useState({
    exam: "",
    examEn: "",
    examType: "test" as ResultExamType,
    className: "",
    classNameEn: "",
    campus: "both" as Result["campus"],
    entryType: "manual" as ResultFormMode,
    studentId: "",
    studentName: "",
    section: "",
    position: "",
    totalMarks: "",
    obtainedMarks: "",
    gpa: "",
    grade: "",
    remarksBn: "",
    remarksEn: "",
  });
  const [classMarks, setClassMarks] = useState<Record<string, Record<string, ClassMarkDraft>>>({});

  const studentById = useMemo(
    () => new Map(students.map((student) => [normalizeSearch(student.studentId), student])),
    [students],
  );

  const examNameOptions = useMemo(() => {
    const names = Array.from(
      new Set(
        items
          .flatMap((item) => [item.exam, item.examEn])
          .map((value) => String(value || "").trim())
          .filter(Boolean),
      ),
    );
    return names.sort((a, b) => a.localeCompare(b));
  }, [items]);

  const classOptions = useMemo(() => buildClassOptions(), []);
  const selectedConfig = useMemo(
    () => classSubjectConfigs.find((item) => normalizeClassName(item.className) === normalizeClassName(form.className)) || null,
    [classSubjectConfigs, form.className],
  );
  const classStudents = useMemo(
    () =>
      students
        .filter((student) => normalizeClassName(student.className) === normalizeClassName(form.className))
        .sort((a, b) => a.roll - b.roll || a.studentName.localeCompare(b.studentName)),
    [form.className, students],
  );

  useEffect(() => {
    if (form.entryType !== "class" || !selectedConfig) return;

    setClassMarks((current) => {
      const next = { ...current };

      classStudents.forEach((student) => {
        const studentMarks = next[student.studentId] || {};
        selectedConfig.subjects.forEach((subject) => {
          studentMarks[subject.id] = studentMarks[subject.id] || { testMark: "", semesterMark: "" };
        });
        next[student.studentId] = studentMarks;
      });

      return next;
    });
  }, [classStudents, form.entryType, selectedConfig]);

  const applyStudentSelection = (student: StudentRecord) => {
    setForm((current) => ({
      ...current,
      studentId: student.studentId || current.studentId,
      studentName: student.studentName || current.studentName,
      className: normalizeClassName(student.className) || current.className,
      classNameEn: normalizeClassName(student.className) || current.classNameEn,
      section: student.section || current.section,
    }));
    setStudentIdFocused(false);
  };

  const studentSuggestions = useMemo(() => {
    const keyword = normalizeSearch(form.studentId);

    if (!keyword) {
      return students.slice(0, 8);
    }

    return students
      .filter((student) => {
        const id = normalizeSearch(student.studentId);
        const name = normalizeSearch(student.studentName);
        return id.includes(keyword) || name.includes(keyword);
      })
      .slice(0, 8);
  }, [form.studentId, students]);

  const classResultsPreview = useMemo(() => {
    if (form.entryType !== "class" || !selectedConfig) return [];

    const rows = classStudents.map((student) => {
      const subjects: ResultSubjectMark[] = selectedConfig.subjects.map((subject, index) => {
        const draft = classMarks[student.studentId]?.[subject.id] || { testMark: "", semesterMark: "" };
        const testMark = form.examType === "semester" ? 0 : clampMark(draft.testMark, subject.testMark);
        const semesterMark = form.examType === "test" ? 0 : clampMark(draft.semesterMark, subject.semesterMark);
        const testMaxMark = form.examType === "semester" ? 0 : subject.testMark;
        const semesterMaxMark = form.examType === "test" ? 0 : subject.semesterMark;

        return {
          id: subject.id || `subject-${index + 1}`,
          name: subject.name,
          nameEn: subject.nameEn,
          testMark,
          semesterMark,
          totalMark: testMark + semesterMark,
          testMaxMark,
          semesterMaxMark,
          totalMaxMark: testMaxMark + semesterMaxMark,
        };
      });

      const obtainedMarks = subjects.reduce((sum, subject) => sum + subject.totalMark, 0);
      const totalMarks = subjects.reduce((sum, subject) => sum + subject.totalMaxMark, 0);
      const { gpa, grade } = calculateGradeFromSubjects(subjects, obtainedMarks, totalMarks);

      return {
        student,
        subjects,
        obtainedMarks,
        totalMarks,
        gpa,
        grade,
      };
    });

    return rankRows(
      rows.map((row) => ({
        ...row,
        roll: row.student.roll || 0,
        studentName: row.student.studentName,
      })),
    );
  }, [classMarks, classStudents, form.entryType, form.examType, selectedConfig]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (form.entryType === "pdf" && !pdf) return;

    setSaving(true);
    try {
      if (form.entryType === "class") {
        if (!selectedConfig) {
          toast.error(t("এই ক্লাসের জন্য আগে বিষয় সেট করুন", "Set subjects for this class first"));
          return;
        }

        if (classStudents.length === 0) {
          toast.error(t("এই ক্লাসে কোনো শিক্ষার্থী পাওয়া যায়নি", "No students found in this class"));
          return;
        }

        await onCreateBatch(
          classResultsPreview.map((row) => ({
            exam: form.exam.trim(),
            examEn: form.examEn.trim() || form.exam.trim(),
            examType: form.examType,
            className: form.className.trim(),
            classNameEn: form.classNameEn.trim() || form.className.trim(),
            campus: form.campus,
            resultType: "personal",
            entryType: "class",
            studentId: row.student.studentId,
            studentName: row.student.studentName,
            section: row.student.section,
            roll: row.student.roll,
            position: row.position,
            totalMarks: row.totalMarks,
            obtainedMarks: row.obtainedMarks,
            gpa: row.gpa,
            grade: row.grade,
            remarksBn: "",
            remarksEn: "",
            subjects: row.subjects,
          })),
        );
      } else {
        await onCreate(
          {
            exam: form.exam.trim(),
            examEn: form.examEn.trim() || form.exam.trim(),
            examType: form.examType,
            className: form.className.trim(),
            classNameEn: form.classNameEn.trim() || form.className.trim(),
            campus: form.campus,
            resultType: form.entryType === "pdf" ? "group" : "personal",
            entryType: form.entryType,
            studentId: form.studentId.trim(),
            studentName: form.studentName.trim(),
            section: form.section.trim(),
            position: Number(form.position || 0),
            totalMarks: Number(form.totalMarks || 0),
            obtainedMarks: Number(form.obtainedMarks || 0),
            gpa: Number(form.gpa || 0),
            grade: form.grade.trim(),
            remarksBn: form.remarksBn.trim(),
            remarksEn: form.remarksEn.trim(),
          },
          form.entryType === "pdf" ? pdf : null,
        );
      }

      setForm({
        exam: "",
        examEn: "",
        examType: "test",
        className: "",
        classNameEn: "",
        campus: "both",
        entryType: "manual",
        studentId: "",
        studentName: "",
        section: "",
        position: "",
        totalMarks: "",
        obtainedMarks: "",
        gpa: "",
        grade: "",
        remarksBn: "",
        remarksEn: "",
      });
      setClassMarks({});
      setPdf(null);
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const personalResults = items.filter((item) => (item.resultType ?? (item.pdfUrl ? "group" : "personal")) === "personal");
  const pdfResults = items.filter((item) => (item.resultType ?? (item.pdfUrl ? "group" : "personal")) === "group");
  const personalResultsByClass = personalResults.reduce<Record<string, Result[]>>((acc, item) => {
    const key = item.className || t("অনির্ধারিত", "Uncategorized");
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});
  const personalClassNames = Object.keys(personalResultsByClass).sort((a, b) => a.localeCompare(b));

  const getCampusLabel = (campus: Result["campus"]) => {
    if (campus === "boys") return t("বালক", "Boys");
    if (campus === "girls") return t("বালিকা", "Girls");
    return t("উভয়", "Both");
  };

  return (
    <ModuleShell
      title={t("রেজাল্ট ম্যানেজমেন্ট", "Results Management")}
      description={t("একক, ক্লাসভিত্তিক ও পিডিএফ রেজাল্ট এখান থেকে যোগ এবং প্রকাশ করুন", "Add and publish single, class-wise, and PDF results from here")}
      actionLabel={showForm ? t("ফর্ম বন্ধ করুন", "Close form") : t("নতুন রেজাল্ট", "New Result")}
      onAction={() => setShowForm((current) => !current)}
      icon={<FileText className="h-5 w-5" />}
    >
      {showForm ? (
        <FormCard onSubmit={submit} saving={saving} submitLabel={t("রেজাল্ট সংরক্ষণ করুন", "Save result")}>
          <BilingualInput
            labelBn="পরীক্ষার নাম"
            labelEn="Exam name"
            valueBn={form.exam}
            valueEn={form.examEn}
            onBnChange={(value) => setForm((current) => ({ ...current, exam: value }))}
            onEnChange={(value) => setForm((current) => ({ ...current, examEn: value }))}
          />

          {examNameOptions.length > 0 ? (
            <Field label={t("আগের পরীক্ষার নাম", "Previous exam names")}>
              <select
                value={examNameOptions.includes(form.exam) ? form.exam : ""}
                onChange={(event) => {
                  const nextExam = event.target.value;
                  setForm((current) => ({
                    ...current,
                    exam: nextExam,
                    examEn: current.examEn || nextExam,
                  }));
                }}
                className="h-11 w-full rounded-2xl border border-input bg-background px-4 text-sm outline-none"
              >
                <option value="">{t("একটি পরীক্ষার নাম নির্বাচন করুন", "Select an existing exam name")}</option>
                {examNameOptions.map((examName) => (
                  <option key={examName} value={examName}>
                    {examName}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <Field label={t("পরীক্ষার ধরন", "Exam type")}>
              <select
                value={form.examType}
                onChange={(event) => setForm((current) => ({ ...current, examType: event.target.value as ResultExamType }))}
                className="h-11 w-full rounded-2xl border border-input bg-background px-4 text-sm outline-none"
              >
                <option value="test">{t("টেস্ট পরীক্ষা", "Test exam")}</option>
                <option value="semester">{t("সেমিস্টার পরীক্ষা", "Semester exam")}</option>
              </select>
            </Field>
            <Field label={t("ক্লাস", "Class")}>
              <select
                value={form.className}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    className: event.target.value,
                    classNameEn: current.classNameEn || event.target.value,
                  }))
                }
                className="h-11 w-full rounded-2xl border border-input bg-background px-4 text-sm outline-none"
              >
                <option value="">{t("একটি ক্লাস নির্বাচন করুন", "Select a class")}</option>
                {classOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("ক্যাম্পাস", "Campus")}>
              <select
                value={form.campus}
                onChange={(event) => setForm((current) => ({ ...current, campus: event.target.value as Result["campus"] }))}
                className="h-11 w-full rounded-2xl border border-input bg-background px-4 text-sm outline-none"
              >
                <option value="both">{t("উভয়", "Both")}</option>
                <option value="boys">{t("বালক", "Boys")}</option>
                <option value="girls">{t("বালিকা", "Girls")}</option>
              </select>
            </Field>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label={t("ক্লাসের ইংরেজি নাম", "Class name in English")}>
              <Input value={form.classNameEn} onChange={(event) => setForm((current) => ({ ...current, classNameEn: event.target.value }))} className="rounded-2xl" />
            </Field>
            <Field label={t("রেজাল্টের ধরন", "Result type")}>
              <select
                value={form.entryType}
                onChange={(event) => setForm((current) => ({ ...current, entryType: event.target.value as ResultFormMode }))}
                className="h-11 w-full rounded-2xl border border-input bg-background px-4 text-sm outline-none"
              >
                <option value="manual">{t("একক রেজাল্ট", "Single result")}</option>
                <option value="class">{t("ক্লাসভিত্তিক রেজাল্ট", "Class-wise result")}</option>
                <option value="pdf">{t("গ্রুপ রেজাল্ট PDF", "Group result PDF")}</option>
              </select>
            </Field>
          </div>

          {form.entryType === "manual" ? (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label={t("স্টুডেন্ট আইডি", "Student ID")}>
                  <div className="relative">
                    <div className="relative">
                      <Input
                        value={form.studentId}
                        onFocus={() => setStudentIdFocused(true)}
                        onBlur={() => setTimeout(() => setStudentIdFocused(false), 120)}
                        onChange={(event) => {
                          const nextStudentId = event.target.value;
                          const matchedStudent = studentById.get(normalizeSearch(nextStudentId));

                          setForm((current) => ({
                            ...current,
                            studentId: nextStudentId,
                            studentName: matchedStudent?.studentName || "",
                            className: matchedStudent?.className || current.className,
                            classNameEn: matchedStudent?.className || current.classNameEn,
                            section: matchedStudent?.section || "",
                          }));
                        }}
                        className="rounded-2xl pl-10"
                        placeholder={t("স্টুডেন্ট আইডি লিখে খুঁজুন", "Type student ID to search")}
                      />
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    </div>
                    {studentIdFocused ? (
                      <div className="absolute z-20 mt-2 max-h-52 w-full overflow-auto rounded-2xl border border-border bg-background p-1 shadow-lg">
                        {studentSuggestions.length > 0 ? (
                          studentSuggestions.map((student) => (
                            <button
                              key={student.id}
                              type="button"
                              onMouseDown={(event) => {
                                event.preventDefault();
                                applyStudentSelection(student);
                              }}
                              className="flex w-full items-start justify-between gap-3 rounded-xl px-3 py-2 text-left hover:bg-secondary"
                            >
                              <span className="font-bengali text-sm font-semibold text-foreground">{student.studentId}</span>
                              <span className="font-bengali text-xs text-muted-foreground">
                                {student.studentName} - {student.className} - {student.section || "-"}
                              </span>
                            </button>
                          ))
                        ) : (
                          <div className="px-3 py-2 font-bengali text-xs text-muted-foreground">
                            {t("কোনো স্টুডেন্ট পাওয়া যায়নি", "No student found")}
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                </Field>
                <Field label={t("শিক্ষার্থীর নাম", "Student name")}>
                  <Input value={form.studentName} onChange={(event) => setForm((current) => ({ ...current, studentName: event.target.value }))} className="rounded-2xl" />
                </Field>
              </div>

              <div className="grid gap-4 md:grid-cols-5">
                <Field label={t("সেকশন", "Section")}>
                  <Input value={form.section} onChange={(event) => setForm((current) => ({ ...current, section: event.target.value }))} className="rounded-2xl" />
                </Field>
                <Field label={t("পজিশন", "Position")}>
                  <Input type="number" min="0" value={form.position} onChange={(event) => setForm((current) => ({ ...current, position: event.target.value }))} className="rounded-2xl" />
                </Field>
                <Field label={t("মোট নম্বর", "Total marks")}>
                  <Input type="number" min="0" value={form.totalMarks} onChange={(event) => setForm((current) => ({ ...current, totalMarks: event.target.value }))} className="rounded-2xl" />
                </Field>
                <Field label={t("প্রাপ্ত নম্বর", "Obtained marks")}>
                  <Input type="number" min="0" value={form.obtainedMarks} onChange={(event) => setForm((current) => ({ ...current, obtainedMarks: event.target.value }))} className="rounded-2xl" />
                </Field>
                <Field label="GPA">
                  <Input type="number" min="0" max="5" step="0.01" value={form.gpa} onChange={(event) => setForm((current) => ({ ...current, gpa: event.target.value }))} className="rounded-2xl" />
                </Field>
              </div>

              <Field label={t("গ্রেড", "Grade")}>
                <Input value={form.grade} onChange={(event) => setForm((current) => ({ ...current, grade: event.target.value }))} className="rounded-2xl" />
              </Field>

              <BilingualTextarea
                labelBn="মন্তব্য"
                labelEn="Remarks"
                valueBn={form.remarksBn}
                valueEn={form.remarksEn}
                onBnChange={(value) => setForm((current) => ({ ...current, remarksBn: value }))}
                onEnChange={(value) => setForm((current) => ({ ...current, remarksEn: value }))}
              />
            </>
          ) : null}

          {form.entryType === "class" ? (
            selectedConfig ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-border/60 bg-secondary/20 px-4 py-3 font-bengali text-sm text-muted-foreground">
                  {form.examType === "test"
                    ? `${t("প্রতি বিষয়ে টেস্ট", "Per subject test")} ${selectedConfig.subjects[0]?.testMark ?? 25}`
                    : `${t("প্রতি বিষয়ে সেমিস্টার", "Per subject semester")} ${selectedConfig.subjects[0]?.semesterMark ?? 75}`}
                  <div className="mt-1 text-xs">
                    {t("প্রতি বিষয়ে কমপক্ষে ৩৩% না পেলে চূড়ান্ত গ্রেড F এবং GPA 0 হবে", "A student must score at least 33% in each subject or the final grade becomes F with GPA 0")}
                  </div>
                </div>

                <div className="overflow-x-auto rounded-3xl border border-border/60">
                  <table className="min-w-[980px] w-full text-sm">
                    <thead className="bg-secondary/30">
                      <tr>
                        <th className="px-3 py-3 text-left font-bengali">{t("রোল", "Roll")}</th>
                        <th className="px-3 py-3 text-left font-bengali">{t("শিক্ষার্থী", "Student")}</th>
                        {selectedConfig.subjects.map((subject) => (
                          <th key={subject.id} className="px-3 py-3 text-left font-bengali">
                            <div>{subject.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {form.examType === "test"
                                ? `${t("টেস্ট", "Test")} ${subject.testMark}`
                                : `${t("সেমিস্টার", "Semester")} ${subject.semesterMark}`}
                            </div>
                          </th>
                        ))}
                        <th className="px-3 py-3 text-left font-bengali">{t("মোট", "Total")}</th>
                        <th className="px-3 py-3 text-left font-bengali">{t("পজিশন", "Position")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classResultsPreview.map((row) => (
                        <tr key={row.student.studentId} className="border-t border-border/50">
                          <td className="px-3 py-3 font-bengali">{row.student.roll || "-"}</td>
                          <td className="px-3 py-3 font-bengali">{row.student.studentName}</td>
                          {selectedConfig.subjects.map((subject) => {
                            const draft = classMarks[row.student.studentId]?.[subject.id] || { testMark: "", semesterMark: "" };
                            return (
                              <td key={`${row.student.studentId}-${subject.id}`} className="px-3 py-3">
                                <Input
                                  type="number"
                                  min="0"
                                  max={form.examType === "test" ? subject.testMark : subject.semesterMark}
                                  value={form.examType === "test" ? draft.testMark : draft.semesterMark}
                                  onChange={(event) =>
                                    setClassMarks((current) => ({
                                      ...current,
                                      [row.student.studentId]: {
                                        ...(current[row.student.studentId] || {}),
                                        [subject.id]: {
                                          ...(current[row.student.studentId]?.[subject.id] || { testMark: "", semesterMark: "" }),
                                          ...(form.examType === "test"
                                            ? { testMark: event.target.value }
                                            : { semesterMark: event.target.value }),
                                        },
                                      },
                                    }))
                                  }
                                  className="h-9 rounded-xl"
                                  placeholder={form.examType === "test" ? t("টেস্ট", "Test") : t("সেমিস্টার", "Semester")}
                                />
                              </td>
                            );
                          })}
                          <td className="px-3 py-3 font-bengali font-semibold">
                            {row.obtainedMarks} / {row.totalMarks}
                          </td>
                          <td className="px-3 py-3 font-bengali font-semibold">{row.position}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <EmptyState
                text={t("এই ক্লাসের জন্য আগে বিষয় সেটআপ করতে হবে", "You need to configure subjects for this class first")}
                description={t("ক্লাস ও বিষয় মেনু থেকে বিষয়, টেস্ট ২৫ এবং সেমিস্টার ৭৫ সেট করুন", "Set subjects, test 25, and semester 75 from the Class Subjects menu")}
              />
            )
          ) : null}

          {form.entryType === "pdf" ? (
            <FilePicker label={t("রেজাল্ট পিডিএফ", "Result PDF")} file={pdf} onFileChange={setPdf} accept="application/pdf" />
          ) : null}
        </FormCard>
      ) : null}

      <Card className={shellCardClass}>
        <CardContent className="space-y-4 p-6">
          {items.length === 0 ? (
            <EmptyState text={t("এখনও কোনো রেজাল্ট আপলোড করা হয়নি", "No results uploaded yet")} />
          ) : (
            <>
              {personalClassNames.map((className) => (
                <div key={className} className="space-y-3 rounded-2xl border border-border/60 bg-background/70 p-4">
                  <p className="font-bengali text-sm font-semibold text-foreground">
                    {t("পার্সোনাল / ক্লাস রেজাল্ট ফোল্ডার", "Personal / Class Result Folder")}: {className}
                  </p>
                  <div className="space-y-3">
                    {personalResultsByClass[className].map((item) => (
                      <ItemCard
                        key={item.id}
                        title={`${item.exam} - ${item.className}`}
                        meta={`${getCampusLabel(item.campus)} • ${item.entryType === "class" ? t("ক্লাসভিত্তিক", "Class-wise") : t("একক", "Single")} • ${item.examType === "test" ? t("টেস্ট", "Test") : item.examType === "semester" ? t("সেমিস্টার", "Semester") : t("সাধারণ", "General")}`}
                        onDelete={() => item.id && void onDelete(item.id)}
                      >
                        <div className="space-y-1">
                          <p className="font-bengali text-sm text-foreground">
                            {item.studentName || "-"} {item.studentId ? `• ${item.studentId}` : ""} {item.roll ? `• ${t("রোল", "Roll")} ${item.roll}` : ""}
                          </p>
                          <p className="font-bengali text-xs text-muted-foreground">
                            {t("প্রাপ্ত", "Obtained")}: {Number(item.obtainedMarks || 0)} / {Number(item.totalMarks || 0)} • GPA: {Number(item.gpa || 0)} • {t("গ্রেড", "Grade")}: {item.grade || "-"}
                          </p>
                          <p className="font-bengali text-xs text-muted-foreground">
                            {t("পজিশন", "Position")}: {Number(item.position || 0) || "-"}
                          </p>
                          {item.subjects?.length ? (
                            <p className="font-bengali text-xs text-muted-foreground">
                              {t("বিষয়", "Subjects")}: {item.subjects.map((subject) => `${subject.name} (${subject.totalMark})`).join(", ")}
                            </p>
                          ) : null}
                          {(item.remarksBn || item.remarksEn) ? <p className="font-bengali text-xs text-muted-foreground">{item.remarksBn || item.remarksEn}</p> : null}
                        </div>
                      </ItemCard>
                    ))}
                  </div>
                </div>
              ))}

              {pdfResults.length > 0 ? (
                <div className="space-y-3 rounded-2xl border border-border/60 bg-background/70 p-4">
                  <p className="font-bengali text-sm font-semibold text-foreground">{t("গ্রুপ রেজাল্ট ফোল্ডার", "Group Result Folder")}</p>
                  <div className="space-y-3">
                    {pdfResults.map((item) => (
                      <ItemCard
                        key={item.id}
                        title={`${item.exam} - ${item.className}`}
                        meta={`${getCampusLabel(item.campus)} • ${t("গ্রুপ", "Group")}${item.examType ? ` • ${item.examType === "test" ? t("টেস্ট", "Test") : t("সেমিস্টার", "Semester")}` : ""}`}
                        onDelete={() => item.id && void onDelete(item.id)}
                      >
                        {item.pdfUrl ? (
                          <a href={getDownloadUrl(item.pdfUrl)} target="_blank" rel="noopener noreferrer" className="font-bengali text-sm text-primary hover:underline">
                            {t("পিডিএফ ডাউনলোড", "Download PDF")}
                          </a>
                        ) : null}
                      </ItemCard>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>
    </ModuleShell>
  );
};

export default ResultsManagerPage;

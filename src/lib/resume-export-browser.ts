import jsPDF from "jspdf";
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from "docx";

type Resume = {
  name?: string;
  headline?: string;
  summary?: string;
  skills?: string[];
  experience?: Array<{ role: string; company: string; period: string; bullets: Array<{ improved: string }> }>;
  projects?: Array<{ name: string; stack: string[]; bullets: string[] }>;
  education?: Array<{ degree: string; school: string; period: string }>;
  certifications?: string[];
  achievements?: string[];
};

export function copyResumeText(r: Resume) {
  void navigator.clipboard.writeText(resumeToText(r));
}

function resumeToText(r: Resume): string {
  const lines: string[] = [];
  if (r.name) lines.push(r.name.toUpperCase());
  if (r.headline) lines.push(r.headline);
  if (r.summary) { lines.push("", "SUMMARY", r.summary); }
  if (r.skills?.length) { lines.push("", "SKILLS", r.skills.join(" · ")); }
  if (r.experience?.length) {
    lines.push("", "EXPERIENCE");
    for (const e of r.experience) {
      lines.push(`${e.role} · ${e.company} — ${e.period}`);
      for (const b of e.bullets ?? []) lines.push(`  • ${b.improved}`);
    }
  }
  if (r.projects?.length) {
    lines.push("", "PROJECTS");
    for (const p of r.projects) {
      lines.push(`${p.name} — ${(p.stack ?? []).join(", ")}`);
      for (const b of p.bullets ?? []) lines.push(`  • ${b}`);
    }
  }
  if (r.education?.length) {
    lines.push("", "EDUCATION");
    for (const e of r.education) lines.push(`${e.degree} · ${e.school} — ${e.period}`);
  }
  if (r.certifications?.length) lines.push("", "CERTIFICATIONS", r.certifications.join(" · "));
  if (r.achievements?.length) {
    lines.push("", "ACHIEVEMENTS");
    for (const a of r.achievements) lines.push(`• ${a}`);
  }
  return lines.join("\n");
}

export function exportResumePdf(r: Resume, _template: string) {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const margin = 56;
  const width = doc.internal.pageSize.getWidth() - margin * 2;
  let y = margin;

  const writeLine = (text: string, opts: { size?: number; bold?: boolean; gap?: number; color?: [number, number, number] } = {}) => {
    const { size = 11, bold = false, gap = 4, color = [15, 23, 42] } = opts;
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    const wrapped = doc.splitTextToSize(text, width);
    for (const ln of wrapped) {
      if (y > doc.internal.pageSize.getHeight() - margin) { doc.addPage(); y = margin; }
      doc.text(ln, margin, y);
      y += size * 1.2 + gap;
    }
  };

  const section = (title: string) => {
    y += 6;
    writeLine(title.toUpperCase(), { size: 10, bold: true, color: [37, 99, 235], gap: 2 });
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y - 2, margin + width, y - 2);
    y += 6;
  };

  writeLine(r.name ?? "Your Name", { size: 22, bold: true, gap: 4 });
  if (r.headline) writeLine(r.headline, { size: 11, color: [100, 116, 139], gap: 6 });

  if (r.summary) { section("Summary"); writeLine(r.summary); }
  if (r.skills?.length) { section("Skills"); writeLine(r.skills.join(" · ")); }
  if (r.experience?.length) {
    section("Experience");
    for (const e of r.experience) {
      writeLine(`${e.role} — ${e.company}  (${e.period})`, { bold: true, gap: 2 });
      for (const b of e.bullets ?? []) writeLine(`• ${b.improved}`, { gap: 2 });
      y += 4;
    }
  }
  if (r.projects?.length) {
    section("Projects");
    for (const p of r.projects) {
      writeLine(`${p.name} — ${(p.stack ?? []).join(", ")}`, { bold: true, gap: 2 });
      for (const b of p.bullets ?? []) writeLine(`• ${b}`, { gap: 2 });
      y += 4;
    }
  }
  if (r.education?.length) {
    section("Education");
    for (const e of r.education) writeLine(`${e.degree} — ${e.school}  (${e.period})`, { gap: 2 });
  }
  if (r.certifications?.length) { section("Certifications"); writeLine(r.certifications.join(" · ")); }
  if (r.achievements?.length) {
    section("Achievements");
    for (const a of r.achievements) writeLine(`• ${a}`, { gap: 2 });
  }

  const filename = `${(r.name ?? "resume").replace(/\s+/g, "_")}_InternIQ.pdf`;
  doc.save(filename);
}

export async function exportResumeDocx(r: Resume) {
  const para = (text: string, opts: { bold?: boolean; heading?: boolean } = {}) =>
    new Paragraph({
      children: [new TextRun({ text, bold: opts.bold, font: "Calibri", size: opts.heading ? 26 : 22 })],
      spacing: { after: 80 },
    });

  const section = (title: string) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [new TextRun({ text: title.toUpperCase(), bold: true, color: "2563EB", font: "Calibri", size: 22 })],
      spacing: { before: 240, after: 120 },
    });

  const children: Paragraph[] = [];
  children.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: r.name ?? "Your Name", bold: true, size: 44, font: "Calibri" })],
  }));
  if (r.headline) children.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: r.headline, color: "64748B", size: 22, font: "Calibri" })],
    spacing: { after: 200 },
  }));

  if (r.summary) { children.push(section("Summary")); children.push(para(r.summary)); }
  if (r.skills?.length) { children.push(section("Skills")); children.push(para(r.skills.join(" · "))); }
  if (r.experience?.length) {
    children.push(section("Experience"));
    for (const e of r.experience) {
      children.push(para(`${e.role} — ${e.company}  (${e.period})`, { bold: true }));
      for (const b of e.bullets ?? []) children.push(para(`• ${b.improved}`));
    }
  }
  if (r.projects?.length) {
    children.push(section("Projects"));
    for (const p of r.projects) {
      children.push(para(`${p.name} — ${(p.stack ?? []).join(", ")}`, { bold: true }));
      for (const b of p.bullets ?? []) children.push(para(`• ${b}`));
    }
  }
  if (r.education?.length) {
    children.push(section("Education"));
    for (const e of r.education) children.push(para(`${e.degree} — ${e.school}  (${e.period})`));
  }
  if (r.certifications?.length) { children.push(section("Certifications")); children.push(para(r.certifications.join(" · "))); }
  if (r.achievements?.length) {
    children.push(section("Achievements"));
    for (const a of r.achievements) children.push(para(`• ${a}`));
  }

  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(r.name ?? "resume").replace(/\s+/g, "_")}_InternIQ.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

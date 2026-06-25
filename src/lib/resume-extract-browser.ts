/**
 * Client-side resume text extraction.
 * - PDFs: pdfjs-dist
 * - Images (PNG/JPG): tesseract.js OCR (lazy-loaded)
 */

export async function extractResumeText(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (file.type === "application/pdf" || name.endsWith(".pdf")) {
    return await extractPdfText(file);
  }
  if (
    file.type === "image/png" ||
    file.type === "image/jpeg" ||
    /\.(png|jpe?g)$/i.test(name)
  ) {
    return await extractImageText(file);
  }
  throw new Error("Unsupported file type. Please upload a PDF, JPG, or PNG.");
}

async function extractPdfText(file: File): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfjsLib: any = await import("pdfjs-dist/build/pdf.mjs" as string);
  const workerSrc: string = (await import("pdfjs-dist/build/pdf.worker.mjs?url" as string)).default;
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  let text = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((it: { str?: string }) => it.str ?? "").join(" ") + "\n";
  }
  return text.trim();
}

async function extractImageText(file: File): Promise<string> {
  const { recognize } = await import("tesseract.js");
  const url = URL.createObjectURL(file);
  try {
    const { data } = await recognize(url, "eng");
    return (data.text ?? "").trim();
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Meaningful (alpha) word count — used to gate analyses on insufficient text. */
export function meaningfulWordCount(text: string): number {
  const matches = text.match(/[A-Za-z][A-Za-z'-]{1,}/g);
  return matches ? matches.length : 0;
}

/** Heuristic resume indicator hit-count from a list of common sections. */
const RESUME_INDICATORS = [
  "education", "experience", "skills", "projects", "internship",
  "certification", "linkedin", "github", "phone", "email",
  "objective", "summary", "achievements",
];
export function resumeIndicatorHits(text: string): number {
  const lower = text.toLowerCase();
  return RESUME_INDICATORS.reduce((n, kw) => (lower.includes(kw) ? n + 1 : n), 0);
}

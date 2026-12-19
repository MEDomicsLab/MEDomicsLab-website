import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import sharp from "sharp";
import { splitList } from "../issue-form-parser.mjs";
import { ensureDir, isValidIsoDate, readJson, writeJson } from "../data-store.mjs";
import {
  AttachmentRejectedError,
  detectFileType,
  downloadAttachment,
  findAttachmentUrls,
} from "../attachments.mjs";
import { slugify } from "../slug.mjs";
import { validateAgainst } from "../validate.mjs";

const run = promisify(execFile);
const pdfOptions = { timeout: 60000, env: { PATH: process.env.PATH, LC_ALL: "C" } };
const previewSize = 3072;

const reject = (message, investigate = false) => ({ ok: false, errors: [message], investigate });

function existingPdfPath(value) {
  return (
    value.startsWith("/publications/") &&
    value.endsWith(".pdf") &&
    path.posix.normalize(value) === value &&
    !value.includes("\\") &&
    !value.includes("\0")
  );
}

async function renderPreview(pdf) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "medomics-poster-"));
  try {
    const input = path.join(temp, "poster.pdf");
    const output = path.join(temp, "preview");
    fs.writeFileSync(input, pdf);
    const { stdout } = await run("pdfinfo", [input], pdfOptions);
    if (!/^Pages:\s+1\s*$/m.test(stdout)) {
      throw new Error("Submit a single-page research poster PDF.");
    }
    await run(
      "pdftoppm",
      [
        "-f",
        "1",
        "-l",
        "1",
        "-scale-to",
        String(previewSize),
        "-singlefile",
        "-png",
        input,
        output,
      ],
      pdfOptions
    );
    return await sharp(`${output}.png`)
      .flatten({ background: "#ffffff" })
      .webp({ quality: 88 })
      .toBuffer({ resolveWithObject: true });
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

export const poster = {
  label: "poster",
  emoji: "🖼️",
  buildPlan(fields) {
    const title = (fields["Poster title"] || "").trim();
    const slug = slugify(fields["Suggested slug"]);
    const date = (fields.Date || "").trim();
    const endDate = (fields["End date"] || "").trim();
    const venue = (fields.Venue || "").trim();
    const source = (fields["Poster PDF"] || "").trim();
    const uploads = findAttachmentUrls(source);
    const reuse = existingPdfPath(source);

    if (!title) return reject("Provide the full poster title.");
    if (!slug || slug.length > 120) return reject("Provide a unique slug up to 120 characters.");
    if (!isValidIsoDate(date)) return reject("Date must be a real calendar date (YYYY-MM-DD).");
    if (endDate && (!isValidIsoDate(endDate) || endDate < date)) {
      return reject("End date must be a real calendar date on or after the first date.");
    }
    if (!reuse && (uploads.length !== 1 || new URL(uploads[0]).protocol !== "https:")) {
      return reject("Attach exactly one PDF or provide its existing /publications/...pdf path.");
    }

    const entry = {
      title,
      date,
      ...(endDate ? { endDate } : {}),
      ...(venue ? { venue } : {}),
    };
    for (const [field, key] of [
      ["Authors", "authors"],
      ["Presenters", "presenters"],
      ["Supervisors", "supervisors"],
      ["Team members", "team"],
    ]) {
      const names = [...new Set(splitList(fields[field]))];
      if (names.length) entry[key] = names;
    }

    return {
      ok: true,
      slug,
      entry,
      source: reuse ? source : uploads[0],
      reuse,
      image: `/images/posters/${slug}.webp`,
      pdf: reuse ? source : `/publications/posters/${slug}.pdf`,
    };
  },

  async apply(root, plan) {
    const dataFile = path.join(root, "src/data/posters.json");
    const current = readJson(dataFile);
    const imageFile = path.join(root, "public", plan.image);
    const pdfFile = path.join(root, "public", plan.pdf);

    if (
      current.some((entry) => entry.image === plan.image || entry.pdf === plan.pdf) ||
      fs.existsSync(imageFile) ||
      (!plan.reuse && fs.existsSync(pdfFile))
    ) {
      return reject("A poster with this slug or PDF already exists in the gallery.");
    }

    let pdf;
    if (plan.reuse) {
      if (!fs.existsSync(pdfFile) || !fs.statSync(pdfFile).isFile()) {
        return reject("The existing PDF was not found. Check its public URL.");
      }
      pdf = fs.readFileSync(pdfFile);
    } else {
      try {
        pdf = await downloadAttachment(plan.source);
      } catch (error) {
        return reject(error.message, !(error instanceof AttachmentRejectedError));
      }
    }
    if (detectFileType(pdf)?.kind !== "pdf") return reject("The attachment must be a PDF file.");

    let preview;
    try {
      preview = await renderPreview(pdf);
    } catch (error) {
      if (error.code === "ENOENT") return reject("The PDF renderer is unavailable.", true);
      return reject("Could not render the poster. Provide an unlocked, valid, single-page PDF.");
    }

    const entry = {
      ...plan.entry,
      image: plan.image,
      pdf: plan.pdf,
      width: preview.info.width,
      height: preview.info.height,
    };
    const next = [...current, entry].sort((a, b) => b.date.localeCompare(a.date));
    const validation = validateAgainst("posters.schema.json", next);
    if (!validation.ok) return validation;

    ensureDir(path.dirname(imageFile));
    fs.writeFileSync(imageFile, preview.data);
    if (!plan.reuse) {
      ensureDir(path.dirname(pdfFile));
      fs.writeFileSync(pdfFile, pdf);
    }
    await writeJson(dataFile, next);

    const message = `feat(posters): add ${entry.title}`;
    return {
      ok: true,
      paths: [dataFile, imageFile, ...(plan.reuse ? [] : [pdfFile])],
      branch: `content/poster-${plan.slug}`,
      commit: message,
      prTitle: message,
      summary: [
        `**Date:** ${entry.date}${entry.endDate ? ` – ${entry.endDate}` : ""}`,
        `**Venue:** ${entry.venue || "(unknown)"}`,
        `**Preview:** ${entry.width} × ${entry.height} WebP`,
        `**PDF:** ${entry.pdf}`,
      ].join("\n"),
    };
  },
};

// The "before → after" card. File names and sizes are illustrative sample data
// (section 7.1), not real user files.
import { ArrowDown, Check, FileText, Image as ImageIcon } from "lucide-react";
import { formatSize } from "@/lib/format-size";
import { t } from "@/lib/t";

const SAMPLE_FILES = [
  { name: "cin-front.jpg", bytes: 3_400_000 },
  { name: "cin-back.jpg", bytes: 3_100_000 },
  { name: "diploma.png", bytes: 5_200_000 },
];
const SAMPLE_RESULT = { name: "dossier.pdf", bytes: 812_000 };

function FileRow({ icon: Icon, name, size, highlighted = false }) {
  return (
    <li className={`flex items-center gap-3 rounded-2xl p-3 ${highlighted ? "bg-brand-soft" : "border border-line"}`}>
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${highlighted ? "bg-brand text-brand-ink" : "bg-brand-soft text-brand"}`}>
        <Icon aria-hidden="true" className="size-5" strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
      <span className="shrink-0 text-sm text-muted tabular-nums">{size}</span>
    </li>
  );
}

export default function HeroCard({ dict, locale }) {
  const total = SAMPLE_FILES.reduce((sum, file) => sum + file.bytes, 0);

  return (
    <figure aria-label={dict.label} className="w-full rounded-hero border border-line bg-surface p-6 md:p-8 lg:w-125">
      <p className="text-sm font-medium text-muted">
        {t(dict.summary, { count: SAMPLE_FILES.length, size: formatSize(total, locale) })}
      </p>
      <ul className="mt-4 space-y-2">
        {SAMPLE_FILES.map((file) => (
          <FileRow key={file.name} icon={ImageIcon} name={file.name} size={formatSize(file.bytes, locale)} />
        ))}
      </ul>

      <div className="my-4 flex justify-center" aria-hidden="true">
        <span className="flex size-10 items-center justify-center rounded-full bg-highlight text-highlight-ink">
          <ArrowDown className="size-5" strokeWidth={2} />
        </span>
      </div>

      <p className="sr-only">{dict.result}</p>
      <ul>
        <FileRow icon={FileText} name={SAMPLE_RESULT.name} size={formatSize(SAMPLE_RESULT.bytes, locale)} highlighted />
      </ul>
      <p className="mt-3 flex items-center gap-2 text-sm font-medium text-brand">
        <Check aria-hidden="true" className="size-4 shrink-0" strokeWidth={2.5} />
        {dict.status}
      </p>
    </figure>
  );
}
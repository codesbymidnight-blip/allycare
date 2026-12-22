export type StatusTone =
  | "neutral"
  | "teal"
  | "purple"
  | "presumptive"
  | "success"
  | "warning"
  | "error";

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: "bg-[#F4F7FB] text-[#333333] border-[#CBD5E1]",
  teal: "bg-[#E6F6F7] text-[#1D6F77] border-[#99DADF]",
  purple: "bg-[#F1EFFA] text-[#5E5399] border-[#C9C2E6]",
  // Calm Lavender/Plum for presumptive positives — NEVER alarm red!
  presumptive: "bg-[#F3EEFA] text-[#6B3FA0] border-[#C8B2E6]",
  success: "bg-[#ECFDF5] text-[#166534] border-[#A7F3D0]",
  warning: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
  error: "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]"
};

export function StatusChip({
  label,
  tone = "neutral"
}: {
  readonly label: string;
  readonly tone?: StatusTone;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}

// Ôn ngắt quãng (biến thể gọn của SM-2): nhớ tốt thì lâu mới gặp lại, quên thì mai gặp lại.
export const GRADES = ["again", "hard", "good", "easy"];

export function nextReview({ reps, lapses, ease, interval_days }, grade) {
  if (grade === "again") return { reps: 0, lapses: lapses + 1, ease: Math.max(1.3, ease - 0.2), interval_days: 1 };
  if (grade === "hard") ease = Math.max(1.3, ease - 0.15);
  if (grade === "easy") ease = Math.min(3, ease + 0.15);
  let days;
  if (reps === 0) days = grade === "easy" ? 3 : 1;
  else if (reps === 1) days = grade === "hard" ? 2 : grade === "easy" ? 5 : 3;
  else {
    const factor = grade === "hard" ? 1.2 : grade === "easy" ? ease * 1.2 : ease;
    days = Math.max(interval_days + 1, Math.round(interval_days * factor));
  }
  return { reps: reps + 1, lapses, ease, interval_days: Math.min(days, 180) };
}

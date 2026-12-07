"use client";

function measureStrength(password: string): { score: number; label: string; color: string; text: string } {
  if (!password) return { score: 0, label: "", color: "bg-slate-200", text: "text-slate-500" };
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  else if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score = Math.max(score, 2);

  if (password.length < 6) return { score: 1, label: "Quá ngắn (tối thiểu 6 ký tự)", color: "bg-red-500", text: "text-red-600" };
  if (score <= 2) return { score: 2, label: "Trung bình", color: "bg-amber-500", text: "text-amber-700" };
  if (score === 3) return { score: 3, label: "Khá mạnh", color: "bg-sky-500", text: "text-sky-700" };
  return { score: 4, label: "Mạnh", color: "bg-emerald-500", text: "text-emerald-700" };
}

export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const { score, label, color, text } = measureStrength(password);

  return (
    <div className="space-y-1.5" aria-live="polite">
      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((bar) => (
          <div
            key={bar}
            className={`ease-pro h-1.5 rounded-full transition-colors duration-200 ${
              bar <= score ? color : "bg-slate-200"
            }`}
          />
        ))}
      </div>
      <p className={`text-xs font-medium ${text}`}>Độ mạnh mật khẩu: {label}</p>
    </div>
  );
}

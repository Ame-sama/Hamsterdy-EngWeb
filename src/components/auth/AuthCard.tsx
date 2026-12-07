import Image from "next/image";
import Link from "next/link";
import { FilmIcon, LayersIcon, MicIcon, ShieldCheckIcon } from "@/components/ui/Icons";

const HIGHLIGHTS = [
  {
    icon: FilmIcon,
    title: "Học qua phim & truyện song ngữ",
    desc: "Bấm vào bất kỳ từ nào trên phụ đề để tra nghĩa và lưu ngay vào bộ nhớ.",
  },
  {
    icon: MicIcon,
    title: "AI chấm Nói & Viết chi tiết",
    desc: "Phân tích phát âm, ngữ pháp và gợi ý sửa câu, nâng cấp từ vựng theo tiêu chí IELTS.",
  },
  {
    icon: LayersIcon,
    title: "Flashcard lặp lại ngắt quãng",
    desc: "Thuật toán FSRS nhắc ôn đúng thời điểm sắp quên để nhớ từ lâu dài.",
  },
];

export function AuthCard({
  title,
  subtitle,
  mode,
  children,
}: {
  title: string;
  subtitle?: string;
  mode?: "login" | "register";
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col bg-slate-50 lg:grid lg:grid-cols-12">
      {/* Left Brand Showcase */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-slate-900 p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-sky-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-orange-500/15 blur-3xl"
        />

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-sky-400">
            <Image src="/logo.png" alt="" width={40} height={40} priority className="h-10 w-10" />
            <span className="font-display text-xl font-extrabold tracking-tight text-white">HamStudy</span>
          </Link>

          <h2 className="mt-12 font-display text-3xl font-extrabold leading-tight tracking-tight text-white">
            Làm chủ tiếng Anh <br />
            <span className="text-sky-400">mỗi ngày một bước tiến.</span>
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-6 text-slate-300">
            Nền tảng học tiếng Anh tích hợp giải trí song ngữ, luyện 4 kỹ năng với AI và đề thi chuẩn quốc tế.
          </p>

          <ul className="mt-10 space-y-6">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-sky-300 ring-1 ring-white/10">
                    <Icon size={18} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="mt-0.5 text-xs leading-5 text-slate-400">{item.desc}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheckIcon size={16} className="text-emerald-400" />
          <span>Miễn phí cho học viên · Theo dõi tiến độ tự động</span>
        </div>
      </aside>

      {/* Right Form Container */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6 lg:col-span-7 lg:py-12">
        {/* Compact mobile header */}
        <div className="mb-6 flex items-center justify-center lg:hidden">
          <Link href="/" className="inline-flex items-center gap-2">
            <Image src="/logo.png" alt="" width={36} height={36} priority className="h-9 w-9" />
            <span className="font-display text-lg font-extrabold text-slate-900">HamStudy</span>
          </Link>
        </div>

        <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-900/8 sm:p-8">
          {mode && (
            <div
              role="tablist"
              aria-label="Chuyển chế độ tài khoản"
              className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1"
            >
              <Link
                href="/login"
                role="tab"
                aria-selected={mode === "login"}
                className={`ease-pro flex min-h-[40px] items-center justify-center rounded-lg text-sm font-semibold transition-all duration-150 ${
                  mode === "login"
                    ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-900/5"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                role="tab"
                aria-selected={mode === "register"}
                className={`ease-pro flex min-h-[40px] items-center justify-center rounded-lg text-sm font-semibold transition-all duration-150 ${
                  mode === "register"
                    ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-900/5"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Đăng ký
              </Link>
            </div>
          )}

          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  );
}

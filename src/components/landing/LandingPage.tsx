import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  AwardIcon,
  FilmIcon,
  LayersIcon,
  SparklesIcon,
  TargetIcon,
} from "@/components/ui/Icons";

const FEATURES = [
  {
    icon: FilmIcon,
    accent: "bg-sky-50 text-sky-600 ring-sky-200/70",
    title: "Giải trí có phụ đề song ngữ",
    text: "Xem phim, đọc truyện theo cấp độ A1–C2. Bấm vào bất kỳ từ nào để xem nghĩa, phiên âm và ví dụ.",
  },
  {
    icon: TargetIcon,
    accent: "bg-orange-50 text-orange-600 ring-orange-200/70",
    title: "Luyện 4 kỹ năng với AI",
    text: "Nghe, Nói, Đọc, Viết và Ngữ pháp chia theo cấp độ; AI chấm phát âm, độ trôi chảy và bài luận chi tiết.",
  },
  {
    icon: AwardIcon,
    accent: "bg-indigo-50 text-indigo-600 ring-indigo-200/70",
    title: "Luyện thi trọn bộ",
    text: "Làm đề IELTS, TOEIC từng kỹ năng hoặc trọn bộ 4 phần Nghe → Đọc → Viết → Nói có đồng hồ và Band Score.",
  },
  {
    icon: LayersIcon,
    accent: "bg-emerald-50 text-emerald-600 ring-emerald-200/70",
    title: "Flashcard lặp lại ngắt quãng",
    text: "Lưu từ chỉ với một cú bấm, ôn đúng lúc sắp quên nhờ thuật toán FSRS thông minh.",
  },
  {
    icon: SparklesIcon,
    accent: "bg-amber-50 text-amber-600 ring-amber-200/70",
    title: "Mục tiêu & chuỗi ngày học",
    text: "Đặt mục tiêu cho từng ngày trong tuần, theo dõi tiến độ tự động và duy trì chuỗi streak.",
  },
];

const STEPS = [
  { title: "Tạo tài khoản", text: "Miễn phí, chỉ cần email và xác minh bằng mã OTP 6 số gửi về hộp thư." },
  { title: "Chọn cấp độ & mục tiêu", text: "Chọn trình độ từ A1 đến C2 và lịch học phù hợp với thời gian biểu của bạn." },
  { title: "Học mỗi ngày", text: "Xem phim, đọc truyện, luyện nói, viết và ôn từ vựng. Tiến độ được ghi lại tự động." },
];

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

const primaryBtn =
  "ease-pro inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-base font-semibold text-white shadow-sm transition duration-150 hover:-translate-y-0.5 hover:bg-sky-700 hover:shadow-md";
const secondaryBtn =
  "ease-pro inline-flex min-h-[46px] items-center justify-center rounded-xl bg-white px-6 py-3 text-base font-semibold text-slate-800 ring-1 ring-slate-300 transition duration-150 hover:bg-slate-50";

/** Public home page for visitors who are not signed in. */
export function LandingPage() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" aria-label="HamStudy" className="flex shrink-0 items-center gap-2.5">
            <Image src="/logo.png" alt="" width={40} height={40} priority className="h-9 w-9" />
            <Image src="/hamstudy.png" alt="HamStudy" width={132} height={28} priority style={{ width: "auto" }} className="hidden h-6 w-auto min-[400px]:block sm:h-7" />
          </Link>
          <nav className="flex shrink-0 items-center gap-2">
            <Link
              href="/login"
              className="inline-flex min-h-[40px] items-center whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Đăng nhập
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-[40px] items-center whitespace-nowrap rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-sky-700"
            >
              Đăng ký
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-b from-sky-50/80 via-white to-white">
          <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:py-24">
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-sky-700 shadow-2xs ring-1 ring-sky-200">
              <SparklesIcon size={14} className="text-orange-500" />
              <span>Học tiếng Anh trực tuyến miễn phí</span>
            </p>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.15] tracking-tight text-slate-900 sm:text-5xl">
              Học tiếng Anh qua <span className="text-sky-600">phim, truyện & AI</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
              Xem nội dung bạn thích với phụ đề song ngữ, tra từ chỉ một cú bấm, luyện đủ 4 kỹ năng và ôn từ vựng mỗi ngày.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/register" className={primaryBtn}>
                <span>Bắt đầu học miễn phí</span>
                <ArrowRightIcon size={18} />
              </Link>
              <Link href="/login" className={secondaryBtn}>
                Tôi đã có tài khoản
              </Link>
            </div>
            <ul className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Cấp độ">
              {LEVELS.map((l) => (
                <li
                  key={l}
                  className="rounded-lg bg-white px-2.5 py-1 font-mono text-xs font-bold text-slate-700 ring-1 ring-slate-200"
                >
                  {l}
                </li>
              ))}
              <li className="ml-1 text-xs font-medium text-slate-500">Mọi trình độ, từ mới bắt đầu đến nâng cao</li>
            </ul>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:py-20" aria-labelledby="features-title">
          <h2 id="features-title" className="text-center font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Mọi thứ bạn cần để tiến bộ mỗi ngày
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">
            Một nơi để giải trí, luyện kỹ năng và luyện thi, với tiến độ được theo dõi tự động.
          </p>
          <ul className="mt-10 flex flex-wrap justify-center gap-5">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <li
                  key={f.title}
                  className="ease-pro w-full rounded-2xl bg-white p-6 ring-1 ring-slate-900/8 transition duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-sky-200 sm:w-[calc(50%-0.625rem)] lg:w-[calc((100%-2.5rem)/3)]"
                >
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${f.accent}`}>
                    <Icon size={20} />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-slate-900">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-600">{f.text}</p>
                </li>
              );
            })}
          </ul>
        </section>

        {/* How it works */}
        <section className="border-y border-slate-200/70 bg-slate-50" aria-labelledby="steps-title">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
            <h2 id="steps-title" className="text-center font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Bắt đầu chỉ với 3 bước
            </h2>
            <ol className="mt-10 grid gap-5 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-2xl bg-white p-6 ring-1 ring-slate-900/8">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-600 font-mono text-sm font-bold text-white">
                    0{i + 1}
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-slate-900">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-600">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Final call to action */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:py-20">
          <div className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-12 text-center text-white shadow-lg sm:px-10 sm:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-sky-500/20 blur-3xl"
            />
            <div className="relative z-10">
              <Image src="/logo.png" alt="" width={72} height={72} className="mx-auto h-16 w-16 rounded-full bg-white p-1.5 shadow-sm" />
              <h2 className="mt-5 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Sẵn sàng học cùng HamStudy?
              </h2>
              <p className="mx-auto mt-2.5 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
                Tạo tài khoản miễn phí và bắt đầu bài học đầu tiên ngay hôm nay.
              </p>
              <Link
                href="/register"
                className="ease-pro mt-7 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-base font-semibold text-white shadow-sm transition duration-150 hover:bg-sky-400"
              >
                <span>Đăng ký miễn phí</span>
                <ArrowRightIcon size={18} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} HamStudy</p>
          <nav className="flex gap-5">
            <Link href="/login" className="font-medium hover:text-slate-800">
              Đăng nhập
            </Link>
            <Link href="/register" className="font-medium hover:text-slate-800">
              Đăng ký
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export type NavItem = {
  label: string;
  href: string;
  /** Path prefixes that also mark this item active (e.g. pages reached from it). */
  match?: string[];
};

export const NAV_ITEMS: NavItem[] = [
  { label: "Trang chủ", href: "/dashboard" },
  { label: "Giải trí", href: "/entertainment" },
  { label: "Kỹ năng", href: "/skills", match: ["/speaking"] },
  { label: "Luyện thi", href: "/exams" },
  { label: "Flashcard", href: "/flashcards" },
  { label: "Mục tiêu", href: "/goals" },
];

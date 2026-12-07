import { describe, expect, it } from "vitest";
import { classifyReuse, ROTATION_GRACE_MS } from "./refresh-reuse";

describe("classifyReuse", () => {
  const now = new Date("2026-10-17T10:00:00Z");
  const ago = (ms: number) => new Date(now.getTime() - ms);

  it("treats reuse right after rotation as a race", () => {
    expect(classifyReuse(ago(0), now)).toBe("race");
    expect(classifyReuse(ago(500), now)).toBe("race");
    expect(classifyReuse(ago(ROTATION_GRACE_MS), now)).toBe("race");
  });

  it("treats reuse after the grace window as theft", () => {
    expect(classifyReuse(ago(ROTATION_GRACE_MS + 1), now)).toBe("theft");
    expect(classifyReuse(ago(24 * 3600_000), now)).toBe("theft");
  });

  it("tolerates small clock skew but not timestamps far in the future", () => {
    expect(classifyReuse(ago(-2_000), now)).toBe("race");
    expect(classifyReuse(ago(-60_000), now)).toBe("theft");
  });

  it("treats a missing or invalid rotation time as theft", () => {
    expect(classifyReuse(null, now)).toBe("theft");
    expect(classifyReuse(undefined, now)).toBe("theft");
    expect(classifyReuse(new Date("invalid"), now)).toBe("theft");
  });

  it("honours a custom grace window", () => {
    expect(classifyReuse(ago(5_000), now, 1_000)).toBe("theft");
  });
});

import { describe, expect, it } from "vitest";
import imageLoader from "@/lib/image-loader";

const sanity = "https://cdn.sanity.io/images/g3425kho/production/70a2f55b02e3b1bcebccfda85672368f33346f48-3840x2160.png?w=320&h=180&q=80&fit=crop&auto=format";

describe("image loader (Sanity CDN instead of Vercel optimizer)", () => {
  it("resizes Sanity images keeping the crop ratio", () => {
    const u = new URL(imageLoader({ src: sanity, width: 640 }));
    expect(u.hostname).toBe("cdn.sanity.io");
    expect(u.searchParams.get("w")).toBe("640");
    expect(u.searchParams.get("h")).toBe("360");
    expect(u.searchParams.get("fit")).toBe("crop");
    expect(u.searchParams.get("auto")).toBe("format");
  });

  it("never upscales past the original size", () => {
    const small = sanity.replace("3840x2160", "1200x675");
    expect(new URL(imageLoader({ src: small, width: 3840 })).searchParams.get("w")).toBe("1200");
  });

  it("passes other images through", () => {
    expect(imageLoader({ src: "/icon.svg", width: 64 })).toBe("/icon.svg");
    expect(imageLoader({ src: "https://img.youtube.com/vi/abc/hqdefault.jpg", width: 640 })).toContain("hqdefault.jpg");
  });
});

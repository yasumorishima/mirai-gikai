import { describe, expect, it } from "vitest";
import { breadcrumbJsonLd } from "./breadcrumb-json-ld";

const BASE = "https://example.com";

describe("breadcrumbJsonLd", () => {
  it("順番とアドレスを付け、今のページにはアドレスを付けない", () => {
    const data = JSON.parse(
      breadcrumbJsonLd(
        [
          { label: "トップ", href: "/" },
          { label: "第4回定例会", href: "/sessions/r08-4/bills" },
          { label: "条例の改正", href: "/bills/a" },
        ],
        BASE
      )
    );
    expect(data["@type"]).toBe("BreadcrumbList");
    expect(data.itemListElement).toEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "トップ",
        item: "https://example.com/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "第4回定例会",
        item: "https://example.com/sessions/r08-4/bills",
      },
      { "@type": "ListItem", position: 3, name: "条例の改正" },
    ]);
  });

  it("題に </script> があっても、script を閉じない", () => {
    const text = breadcrumbJsonLd([{ label: "</script>" }], BASE);
    expect(text).not.toContain("<");
    expect(JSON.parse(text).itemListElement[0].name).toBe("</script>");
  });
});

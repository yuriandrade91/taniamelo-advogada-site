import { describe, expect, it } from "vitest";
import { getSiteStructuredData } from "@/components/site/siteStructuredData";

describe("dados estruturados do site", () => {
  it("identifica a advogada, a organização, a cidade e os perfis públicos", () => {
    const graph = getSiteStructuredData()["@graph"];
    const person = graph.find((node) => node["@type"] === "Person");
    const organization = graph.find(
      (node) =>
        Array.isArray(node["@type"]) &&
        node["@type"].includes("Organization"),
    );

    expect(person).toMatchObject({
      name: "Tânia Melo",
      jobTitle: "Advogada previdenciária",
      address: {
        addressLocality: "Rio de Janeiro",
        addressRegion: "RJ",
        addressCountry: "BR",
      },
      sameAs: expect.arrayContaining([
        "https://www.instagram.com/advogadataniamelo",
      ]),
    });
    expect(organization).toMatchObject({
      telephone: "+5521995275421",
    });
  });
});

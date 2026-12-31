import { loader } from "./api.calendar";
import { errorHandlers } from "~/../test/mocks/handlers";
import { server } from "~/../test/mocks/server";
import { createLoaderArgs } from "~/../test/utils/createDataFunctionArgs";

const callLoader = (fileName: string) =>
  loader(
    createLoaderArgs(new Request(`http://localhost/api/calendar/${fileName}`), {
      ip: "127.0.0.1",
      params: { fileName },
    }),
  );

async function expectStatus(fileName: string, status: number) {
  try {
    await callLoader(fileName);
    expect.fail("Expected loader to throw");
  } catch (error) {
    expect(error).toBeInstanceOf(Response);
    expect((error as Response).status).toBe(status);
  }
}

describe("api.calendar loader", () => {
  it("returns the class as a calendar file", async () => {
    const response = await callLoader("456.ics");
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe(
      "text/calendar; charset=utf-8",
    );
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
    const ics = await response.text();
    expect(ics).toContain("SUMMARY:Hatha Yoga avec Delphine Leblanc");
    expect(ics).toContain("DTSTART:20250315T080000Z");
    expect(ics).toContain("DTEND:20250315T090000Z");
  });

  it.each(["999.ics", "458.ics", "456", "456.ics.exe", "abc.ics"])(
    "returns a 404 for %s",
    async (fileName) => {
      await expectStatus(fileName, 404);
    },
  );

  it("returns a 503 when Shopify fails", async () => {
    server.use(...errorHandlers);
    await expectStatus("456.ics", 503);
  });
});

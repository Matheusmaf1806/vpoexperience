import { describe, expect, it } from "vitest";
import ids from "../data/luxury.json";
import picks from "../data/luxury-photos.json";
import houses from "../data/house-photos.json";
import { insidePhotos, luxuryVisit } from "../src/server/luxury";
import { mediaUrl } from "../src/server/media";

const DATA = picks as Record<string, { line: string; photos: string[]; stage?: number; rooms?: Record<string, string> }>;

describe("fotos da linha Luxury", () => {
  it("toda casa da seleção tem frase e fotos que existem no cadastro, e nenhuma abre pela fachada", () => {
    const rooms = new Map((houses as { p: string; photos: { url: string; room: string }[] }[]).map((h) => [h.p, new Map(h.photos.map((x) => [x.url, x.room]))]));
    for (const id of ids as string[]) {
      expect(DATA[id]?.line, id).toBeTruthy();
      expect(new Set(DATA[id].photos).size, id).toBeGreaterThanOrEqual(3);
      for (const u of DATA[id].photos) expect(rooms.get(id)?.has(u), `${id} ${u}`).toBe(true);
      for (const [room, u] of Object.entries(DATA[id].rooms ?? {})) expect(rooms.get(id)?.get(u), `${id} ${room}`).toBe(room);
      expect(["living", "kitchen"], id).toContain(rooms.get(id)?.get(DATA[id].photos[0]));
    }
    expect(new Set(Object.values(DATA).map((d) => d.line)).size).toBe(Object.keys(DATA).length);
  });

  it("casa incluída pelo painel usa sala, cozinha e quarto", () => {
    expect(insidePhotos(new Map([["f", "outside"], ["q", "bedroom"], ["s", "living"], ["c", "kitchen"]]))).toEqual(["s", "c", "q"]);
    expect(insidePhotos(undefined)).toEqual([]);
  });

  it("passeio: começa pela sala, nunca passa pela fachada e só usa foto que está na galeria", () => {
    for (const id of ids as string[]) {
      const photos = (houses as { p: string; photos: { url: string; room: string }[] }[]).find((h) => h.p === id)!.photos.map((x) => ({ url: mediaUrl(x.url)!, room: x.room }));
      const visit = luxuryVisit(id, photos);
      expect(visit.length, id).toBeGreaterThanOrEqual(2);
      expect(visit.map((v) => v.room), id).not.toContain("outside");
    }
    const other = luxuryVisit("casa-nova", [{ url: "/f", room: "outside" }, { url: "/j", room: "fun" }, { url: "/q", room: "bedroom" }, { url: "/s", room: "living" }]);
    expect(other).toEqual([{ room: "living", url: "/s" }, { room: "bedroom", url: "/q" }]);
  });
});

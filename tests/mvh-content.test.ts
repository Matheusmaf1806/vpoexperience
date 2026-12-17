import { describe, expect, it } from "vitest";
import { bedroomsOf, bedsPt, cleanCaption, featuresOf, parseDescription, pickCover, placeOf, poisNear, roomFromVision, roomOf, titlePt, typeLabel, unitCode } from "@/server/suppliers/mvh/content";
import { applyHouseFilters, communitiesOf, filtersQuery, parseHouseFilters } from "@/app/loja/[slug]/_lib/houses";
import { Decimal } from "@/server/pricing/money";
import type { PricedSummary } from "@/server/catalog";

// trecho no modelo das descrições da Master
const DESC = `• Resort: Encore At Reunion
• NO ACCESS TO RESORT AMENITIES
• 10 Bedrooms/ 10.5 Bathrooms/ Sleeps 20

DETAILS
• 6,351 sqft
• Central AC
• Private Screened-In Pool + Child Safety Pool Fence
• Washer & Dryer
• Washcloths Are Not Provided
• Pack 'n play/ High Chair (Free Upon Request)
• Toy Story themed game room

- BEDROOM SETUP

FIRST FLOOR
Bedroom 1: 2 Twin Beds
Bedroom 2: 1 King Bed (Private Bathroom)

SECOND FLOOR
Bedroom 3: 1 Bunk Bed (Twin Over Full) (Private Bathroom) - Mickey Theme
Bedroom 4: 2 Full Beds
Bedroom 5: 1 Queen Bed + 1 Twin Bed

- USEFUL INFORMATION
• THIS HOME IS SELF-CATERING
If the online seller uses USPS, it will not get delivered.`;

describe("descrição da Master em português", () => {
  it("metragem, itens, avisos e quartos", () => {
    const p = parseDescription(DESC);
    expect(p.sqft).toBe(6351);
    const keys = p.features.map((f) => f.key);
    expect(keys.slice(0, 2)).toEqual(["pool", "poolSafety"]); // o que vende primeiro
    expect(keys).toEqual(expect.arrayContaining(["ac", "laundry", "baby", "games", "themed"]));
    // "Washcloths Are Not Provided" não vira item da casa
    expect(keys).not.toContain("linens");
    expect(p.notices.join(" ")).toMatch(/não dá acesso ao clube/);
    expect(p.notices.join(" ")).toMatch(/Toalhas de rosto/);
    expect(p.notices.join(" ")).toMatch(/USPS/);
    expect(p.bedrooms).toHaveLength(5);
  });

  it("quartos por andar, camas, suíte e tema", () => {
    const b = bedroomsOf(DESC);
    expect(b[0]).toMatchObject({ floor: "Térreo", name: "Quarto 1", beds: "2 camas de solteiro", privateBath: false });
    expect(b[1]).toMatchObject({ beds: "1 cama king", privateBath: true });
    expect(b[2]).toMatchObject({ floor: "1º andar", beds: "1 beliche (solteiro sobre casal)", privateBath: true, theme: "Mickey" });
    expect(b[3].beds).toBe("2 camas de casal");
    expect(b[4].beds).toBe("1 cama queen + 1 cama de solteiro");
  });

  it("camas soltas", () => {
    expect(bedsPt("2 Bunk Beds (Full Over Full)")).toBe("2 beliches (casal sobre casal)");
    expect(bedsPt("1 Sofa Bed")).toBe("1 sofá-cama");
  });

  it("itens sem descrição: a piscina vem do cadastro", () => {
    expect(featuresOf([], { pool: true })).toEqual([{ key: "pool", label: "Piscina privativa" }]);
  });

  it("legendas: ambiente quando é legenda de verdade, nunca nome de arquivo", () => {
    expect(roomOf(cleanCaption("Private pool & spa"))).toBe("pool");
    expect(roomOf(cleanCaption("Minions themed bedroom"))).toBe("fun");
    expect(roomOf(cleanCaption("Kitchen"))).toBe("kitchen");
    expect(cleanCaption("205 Southfield Street (61).jpg")).toBeNull();
    expect(cleanCaption("WhatsAppImage2026-10-28at16.59")).toBeNull();
    expect(roomOf(null)).toBe("other");
  });

  it("título em português e código da casa", () => {
    expect(titlePt({ property_type: "house", bedrooms: 5, community_name: "Windsor Cay", headline: "5 BD/ 4.5 BA/ Windsor Cay (16065 BW)" })).toBe("Casa de 5 quartos em Windsor Cay");
    expect(titlePt({ property_type: "townhouse", bedrooms: 4, community_name: "Storey Lake", headline: "Themed Home 4 BD" })).toBe("Townhouse temático de 4 quartos em Storey Lake");
    expect(titlePt({ property_type: "apartment", bedrooms: 1, community_name: null, city: "Miami" })).toBe("Apartamento de 1 quarto em Miami");
    expect(unitCode("5 BD/ 4.5 BA/ Windsor Cay (16065 BW)")).toBe("16065 BW");
    expect(unitCode("Luxury Escape 5 BD/ 5.5 BA/ Windsor Cay - 16105 PF")).toBe("16105 PF");
    expect(typeLabel("cabin")).toBe("Chalé");
  });

  it("distâncias até os parques só na região de Orlando", () => {
    const encore = { lat: 28.2766, lng: -81.6067 };
    const pois = poisNear(encore);
    expect(pois.map((p) => p.key)).toContain("mk");
    const mk = pois.find((p) => p.key === "mk")!;
    expect(mk.km).toBeGreaterThan(10);
    expect(mk.km).toBeLessThan(30);
    expect(mk.minutes % 5).toBe(0);
    expect(poisNear({ lat: 25.7791, lng: -80.1918 })).toEqual([]);
    expect(placeOf(null, encore)).toBe("Orlando");
    expect(placeOf(null, { lat: 25.7791, lng: -80.1918 })).toBe("Miami");
    expect(placeOf(null, { lat: 28.32, lng: -80.61 })).toBe("Cocoa Beach");
  });
});

describe("filtros da lista de casas", () => {
  const house = (id: string, o: { bedrooms: number; pool: boolean; community: string; price: number; type?: string; guests?: number }): PricedSummary =>
    ({
      supplierCode: "MASTER_VACATION_HOME",
      supplierName: "x",
      category: "HOUSES",
      productId: id,
      title: id,
      location: "",
      destination: "Orlando",
      imageUrl: `/m/${id}`,
      tags: [],
      currency: "USD",
      lines: [],
      house: { bedrooms: o.bedrooms, bathrooms: 2, maxGuests: o.guests ?? o.bedrooms * 2, privatePool: o.pool, type: o.type ?? "Casa", community: o.community, place: "Orlando" },
      price: { pix: new Decimal(o.price), installment: new Decimal(o.price), plan: { count: 10, installment: new Decimal(o.price / 10) } },
      offers: 1,
    }) as unknown as PricedSummary;
  const list = [
    house("a", { bedrooms: 3, pool: false, community: "Storey Lake", price: 900, type: "Townhouse" }),
    house("b", { bedrooms: 6, pool: true, community: "Solterra", price: 2100 }),
    house("c", { bedrooms: 8, pool: true, community: "Solterra", price: 1500 }),
    house("d", { bedrooms: 5, pool: true, community: "Storey Lake", price: 1200 }),
  ];

  it("lê a URL e devolve só o que difere do padrão", () => {
    const f = parseHouseFilters({ condominio: "Solterra", quartos_min: "6", piscina: "1", ordem: "preco", view: "mapa", pagina: "abc" });
    expect(f).toMatchObject({ condominio: "Solterra", quartos: 6, piscina: true, ordem: "preco", view: "mapa", pagina: 1 });
    expect(filtersQuery(f)).toEqual({ condominio: "Solterra", quartos_min: "6", piscina: "1", ordem: "preco", view: "mapa" });
    expect(parseHouseFilters({ quartos_min: "999", ordem: "x" })).toMatchObject({ quartos: 0, ordem: "relevancia" });
  });

  it("filtra e ordena", () => {
    expect(applyHouseFilters(list, parseHouseFilters({ piscina: "1", ordem: "preco" })).map((p) => p.productId)).toEqual(["d", "c", "b"]);
    expect(applyHouseFilters(list, parseHouseFilters({ condominio: "Solterra", quartos_min: "7" })).map((p) => p.productId)).toEqual(["c"]);
    expect(applyHouseFilters(list, parseHouseFilters({ tipo: "Townhouse" })).map((p) => p.productId)).toEqual(["a"]);
    // padrão: piscina e casas maiores na frente
    expect(applyHouseFilters(list, parseHouseFilters({}))[0].productId).toBe("c");
  });

  it("condomínios com contagem, piscina e menor diária", () => {
    const c = communitiesOf(list);
    expect(c.map((x) => [x.name, x.count, x.pool, x.min.toNumber()])).toEqual([
      ["Storey Lake", 2, 1, 900],
      ["Solterra", 2, 2, 1500],
    ]);
  });
});

describe("ambiente pela imagem (Vision)", () => {
  it("lê os rótulos reais do Vision", () => {
    expect(roomFromVision({ bedroom: 85, interior_room: 85, bed: 81, bedding: 60 })).toBe("bedroom");
    expect(roomFromVision({ structure: 79, cabinet: 74, bathroom: 69, toilet_seat: 67 })).toBe("bathroom");
    expect(roomFromVision({ liquid: 93, pool: 93, water: 93, outdoor: 93, sky: 93 })).toBe("pool");
    expect(roomFromVision({ outdoor: 92, land: 86, driveway: 86, road: 86, building: 80 })).toBe("outside");
    expect(roomFromVision({ recreation: 58, sport: 58, billiards: 58 })).toBe("fun");
    expect(roomFromVision({ structure: 88, cabinet: 88, interior_room: 62, kitchen: 62, kitchen_countertop: 60 })).toBe("kitchen");
    expect(roomFromVision({ interior_room: 61, living_room: 61, sofa: 55 })).toBe("living");
    expect(roomFromVision({ document: 31, screenshot: 29, printed_page: 21 })).toBe("info");
    expect(roomFromVision({})).toBe("other");
  });

  it("usa o nome do arquivo para planta e fotos do condomínio, mas não para colagens da própria casa", () => {
    expect(roomFromVision({ interior_room: 70 }, "2177FloorPlan")).toBe("info");
    expect(roomFromVision({ outdoor: 90, pool: 80 }, "WindsorIslandcollagesAerial01")).toBe("resort");
    expect(roomFromVision({ bathroom: 70 }, "205collages")).toBe("bathroom");
  });

  it("escolhe a capa: a fachada, nunca a piscina se houver outra", () => {
    expect(pickCover([{ url: "a", room: "outside" }, { url: "b", room: "pool" }])).toBe("a");
    expect(pickCover([{ url: "a", room: "living" }, { url: "b", room: "outside" }, { url: "c", room: "pool" }])).toBe("b");
    expect(pickCover([{ url: "a", room: "info" }, { url: "b", room: "living" }])).toBe("b");
    expect(pickCover([])).toBeNull();
  });
});


describe("classifyPhoto e smoothRooms", () => {
  it("usa o nome do arquivo quando ele diz o cômodo", async () => {
    const { classifyPhoto } = await import("@/server/suppliers/mvh/content");
    expect(classifyPhoto({ sofa: 60 }, "HomeTheater_2").room).toBe("fun");
    expect(classifyPhoto({ sofa: 60 }, "Lanai-3").room).toBe("pool");
    expect(classifyPhoto({ cabinet: 50 }, "LaundryRoom").room).toBe("other");
    expect(classifyPhoto({ interior_room: 70 }, "8995AmeliaDownsTrail(3)").sure).toBe(false);
    expect(classifyPhoto({ outdoor: 60, building: 50 }, "Twin Lakes Spacious").room).toBe("outside");
  });
  it("corrige a duvidosa entre duas fotos do mesmo cômodo e o bloco final do condomínio", async () => {
    const { smoothRooms } = await import("@/server/suppliers/mvh/content");
    const s = (room: string, sure = true) => ({ room: room as never, sure });
    expect(smoothRooms([s("bedroom"), s("other", false), s("bedroom"), s("living", false), s("bathroom")])).toEqual(["bedroom", "bedroom", "bedroom", "living", "bathroom"]);
    expect(smoothRooms([s("pool"), s("resort"), s("living", false), s("resort"), s("fun", false)])).toEqual(["pool", "resort", "resort", "resort", "resort"]);
  });
});

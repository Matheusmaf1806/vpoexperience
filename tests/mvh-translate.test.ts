import { describe, expect, it } from "vitest";
import { translateDescription, translateLine } from "../src/server/suppliers/mvh/translate";
import { LOCAL_FEE, localFees } from "../src/server/suppliers/mvh/local-fees";

describe("Descrição da casa em português", () => {
  it("leva os números da frase original para a tradução", () => {
    expect(translateLine("Minimum: 2 consecutive days")).toBe("Mínimo de 2 dias seguidos");
    expect(translateLine("Cost: $75 all stay")).toBe("Custo: US$ 75 pela estadia inteira");
  });

  it("converte a temperatura para Celsius", () => {
    expect(translateLine("Temperature will not exceed 95F")).toBe("A temperatura não passa de 35 °C.");
  });

  it("frase desconhecida não vira inglês no site", () => {
    expect(translateLine("Some brand new sentence nobody translated")).toBeNull();
    expect(JSON.stringify(translateDescription("Some brand new sentence nobody translated"))).not.toContain("brand new");
  });

  it("não repete a mesma frase", () => {
    const t = JSON.stringify(translateDescription("• No street parking. Street parking is not permitted.\n• Parking in the street is not allowed."));
    expect(t.match(/proibido estacionar na rua/g)).toHaveLength(1);
  });
});

describe("Taxa do condomínio fora do total", () => {
  it("avisa a taxa obrigatória por dia e a taxa por veículo", () => {
    expect(localFees("REGAL PALMS RESORT - $20 + 12% tax PER DAY / PER HOME\nIt is paid directly at check-in.\nThis fee is mandatory.")).toEqual([`${LOCAL_FEE}US$ 20 + 12% de imposto por dia, pagos no check-in.`]);
    expect(localFees("There is a resort fee of $20.00 that is charged per vehicle.")).toEqual([`${LOCAL_FEE}US$ 20 por veículo, pagos na chegada.`]);
  });

  it("serviço opcional não vira taxa", () => {
    expect(localFees("POOL HEAT - OPTIONAL\nCost: $35 per day")).toEqual([]);
  });
});

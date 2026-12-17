/** Regras das casas: o resumo aparece em "Bom saber" e o texto completo nos Termos (#regras). */
export type HouseRule = { key: "horario" | "hospedes" | "fumo" | "animais" | "festas" | "ar"; title: string; short: string; full: string };

export function houseRules(opts: { checkIn?: string | null; checkOut?: string | null; maxGuests?: number | null } = {}): HouseRule[] {
  const inn = opts.checkIn || "16h";
  const out = opts.checkOut || "10h";
  return [
    {
      key: "horario",
      title: "Entrada e saída",
      short: `Check-in a partir das ${inn} e check-out até as ${out}.`,
      full: `O check-in é a partir das ${inn} e o check-out até as ${out}, salvo quando a página da casa informar outro horário. A entrada é pela fechadura eletrônica, com um código que vale só para a sua estadia. Entrar antes ou sair depois depende de autorização e pode ter custo.`,
    },
    {
      key: "hospedes",
      title: "Número de hóspedes",
      short: opts.maxGuests ? `No máximo ${opts.maxGuests} pessoas, contando crianças e bebês.` : "Respeite o máximo de hóspedes da casa.",
      full: "Cada casa tem um número máximo de hóspedes, que inclui crianças e bebês e aparece na página dela. Receber mais pessoas do que o permitido pode levar ao encerramento da estadia, sem reembolso.",
    },
    {
      key: "fumo",
      title: "Proibido fumar",
      short: "Não é permitido fumar, nem dentro nem na área externa.",
      full: "Não é permitido fumar na casa, na garagem, na varanda ou na área da piscina. Isso vale também para cigarro eletrônico. Se houver sinal de fumo, a limpeza especial é cobrada de quem reservou.",
    },
    {
      key: "animais",
      title: "Sem animais",
      short: "Animais de estimação não são aceitos.",
      full: "As casas não recebem animais de estimação, a menos que a página da casa diga o contrário. Se você precisa viajar com um animal de serviço, fale com a VPO antes de reservar.",
    },
    {
      key: "festas",
      title: "Sem festas",
      short: "Festas e eventos não são permitidos.",
      full: "Festas, eventos e reuniões com pessoas de fora da reserva não são permitidos. Os condomínios têm horário de silêncio e regras próprias, que também precisam ser respeitadas.",
    },
    {
      key: "ar",
      title: "Ar-condicionado",
      short: "Use entre 22 °C e 26 °C, com portas e janelas fechadas.",
      full: "Mantenha o termostato entre 22 °C e 26 °C (72 °F a 78 °F) e as portas e janelas fechadas. Abaixo disso, o equipamento pode congelar e parar de funcionar.",
    },
  ];
}

/**
 * Textos legais de cada loja (Termos de uso, Privacidade/LGPD e Cancelamento e reembolso), montados com
 * os dados da agência e da empresa da plataforma. São um ponto de partida sólido e em linguagem simples:
 * a agência e a VPO devem revisar com o jurídico antes de usar em produção (README).
 */
import { cancellationTiers, type CancellationRules } from "./cancellation";
import { houseRules } from "./house-rules";

export type LegalStore = {
  name: string;
  legalName?: string | null;
  document?: string | null;
  address?: string | null;
  cadastur?: string | null;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  policyNotes?: string | null;
  hasTracking?: boolean;
  /** Compra enviada pelo servidor para a Meta (API de conversões). */
  hasServerConversions?: boolean;
};

export type LegalCompany = { legalName: string; document: string; address: string; privacyEmail: string };

export type LegalSection = { id?: string; title: string; paragraphs: string[]; list?: string[] };
export type LegalDoc = { title: string; intro: string; sections: LegalSection[] };

export const LEGAL_UPDATED_AT = "17/12/2026";

const agencyId = (s: LegalStore) =>
  [s.legalName && s.legalName !== s.name ? `${s.name} (${s.legalName})` : s.name, s.document ? `CNPJ ${s.document}` : null, s.cadastur ? `Cadastur ${s.cadastur}` : null]
    .filter(Boolean)
    .join(", ");

const contactLine = (s: LegalStore) =>
  [s.email && `e-mail ${s.email}`, s.whatsapp && `WhatsApp ${s.whatsapp}`, !s.whatsapp && s.phone && `telefone ${s.phone}`].filter(Boolean).join(", ") || "os canais de atendimento informados na loja";

const platform = (c: LegalCompany) => (c.legalName ? `${c.legalName}${c.document ? ` (CNPJ ${c.document})` : ""}` : "a plataforma de tecnologia e pagamentos contratada pela agência");

export function termsOfUse(s: LegalStore, c: LegalCompany): LegalDoc {
  return {
    title: "Termos de uso",
    intro: `Estes termos valem para quem navega e compra nesta loja. Ao finalizar uma compra, você concorda com eles e com a Política de privacidade e a Política de cancelamento e reembolso.`,
    sections: [
      {
        title: "1. Quem vende",
        paragraphs: [
          `Esta loja é da agência de viagens ${agencyId(s)}${s.address ? `, com endereço em ${s.address}` : ""}, responsável pelo atendimento e pela venda dos serviços.`,
          `A tecnologia da loja e o processamento dos pagamentos são feitos por ${platform(c)}, que repassa à agência e aos fornecedores os valores de cada reserva.`,
        ],
      },
      {
        title: "2. Os serviços",
        paragraphs: [
          "As casas de temporada são administradas por empresas parceiras em Orlando, que cuidam da limpeza, da manutenção e do acesso. Outros serviços, como ingressos, transfer e aluguel de carro, são prestados por parceiros e contratados à parte. A agência faz a intermediação da compra, como prevê a Lei Geral do Turismo (Lei 11.771/2008).",
          "As fotos e as descrições são da própria casa reservada. Móveis e itens de decoração podem ser trocados ou passar por manutenção ao longo do ano. Em caso de dúvida sobre um detalhe importante para você, fale com a agência antes de reservar.",
        ],
      },
      {
        title: "3. Preços e pagamento",
        paragraphs: [
          "Os preços são mostrados em reais (R$). O preço da casa já inclui taxas e impostos. Valores cobrados em moeda estrangeira são convertidos pela cotação do dia, e o valor em reais fica fixo no momento do pagamento.",
          "Preço e disponibilidade só ficam garantidos quando o pagamento é confirmado. Até lá, podem mudar, e o sistema confere tudo de novo antes de cobrar.",
          "O pagamento pode ser feito no Pix ou no cartão (parcelado conforme as condições mostradas no checkout). A loja não guarda os dados completos do cartão: eles são processados pelo meio de pagamento.",
        ],
      },
      {
        title: "4. Reserva e voucher",
        paragraphs: [
          "Depois do pagamento, a reserva é confirmada e o voucher fica disponível na página do pedido. Ele também é enviado por e-mail assim que fica pronto, com o endereço e as instruções de acesso à casa.",
          "Se, depois do pagamento, a casa não puder ser confirmada, a agência oferece uma casa equivalente ou devolve o valor pago.",
        ],
      },
      {
        title: "5. Responsabilidades do viajante",
        paragraphs: ["Para a viagem dar certo, cabe a quem compra:"],
        list: [
          "informar os nomes dos viajantes exatamente como nos documentos;",
          "manter em dia passaporte, vistos, vacinas e autorizações de viagem de menores, conforme o destino;",
          "respeitar os horários de check-in e check-out e as regras da casa e do condomínio;",
          "manter os dados de contato atualizados para receber os vouchers e avisos.",
        ],
      },
      { title: "6. Cancelamento e alterações", paragraphs: ["As regras estão na Política de cancelamento e reembolso, e a condição da sua reserva aparece antes do pagamento."] },
      {
        id: "regras",
        title: "7. Regras da casa",
        paragraphs: ["Valem para todas as pessoas da reserva, durante toda a estadia:"],
        list: houseRules().map((r) => `${r.title}: ${r.full}`),
      },
      {
        title: "8. Durante a estadia",
        paragraphs: ["O que está incluído e o que é opcional:"],
        list: [
          "Limpeza: a casa é entregue limpa e vistoriada. Não há limpeza diária; uma limpeza extra no meio da estadia pode ser contratada à parte.",
          "Kit inicial: a casa tem uma quantidade pequena de papel higiênico, papel-toalha, sacos de lixo, sabonete, shampoo e detergente, para o primeiro dia. Depois disso, as compras ficam por conta dos hóspedes.",
          "Roupa de cama e banho: lençóis e toalhas de banho estão incluídos. Toalhas de rosto e toalhas para a piscina ou a praia não estão.",
          "Piscina: a limpeza é semanal, feita por profissionais. Não há salva-vidas, e crianças precisam estar sempre acompanhadas de um adulto.",
          "Aquecimento da piscina: é opcional e cobrado por dia, com mínimo de 2 dias seguidos e pedido com 48 horas de antecedência. A água leva até 24 horas para aquecer. Em dias muito frios o aquecedor perde eficiência, e nesse caso não há devolução do valor.",
          "Churrasqueira: só pode ser usada onde o condomínio permite, e o aluguel é cobrado à parte. Depois do uso, ela precisa ser limpa.",
          "Estacionamento: as vagas e as regras dependem da casa e do condomínio e são informadas antes da chegada. Trailers, ônibus, barcos e veículos comerciais não são permitidos. Veículo em local proibido pode ser guinchado, por conta do hóspede.",
          "Encomendas: o correio americano (USPS) não entrega nas casas. Para compras pela internet, escolha lojas que enviam por UPS, FedEx ou DHL. A VPO e a administração da casa não se responsabilizam por encomendas extraviadas.",
          "Danos: estragos causados durante a estadia e objetos que faltarem são cobrados de quem fez a reserva.",
        ],
      },
      {
        title: "9. Conta na loja",
        paragraphs: ["A conta é pessoal. Guarde a sua senha e avise a agência se notar algum acesso que não foi seu. Você pode criar uma nova senha a qualquer momento em “Esqueci minha senha”."],
      },
      { title: "10. Atendimento", paragraphs: [`Fale com a ${s.name} por ${contactLine(s)}. Tenha em mãos o número do pedido.`] },
      { title: "11. Lei aplicável", paragraphs: ["Estes termos seguem a legislação brasileira, incluindo o Código de Defesa do Consumidor (Lei 8.078/1990)."] },
    ],
  };
}

export function privacyPolicy(s: LegalStore, c: LegalCompany): LegalDoc {
  const dpo = c.privacyEmail || s.email;
  return {
    title: "Política de privacidade",
    intro: `Como a ${s.name} trata os seus dados pessoais, de acordo com a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).`,
    sections: [
      {
        title: "1. Quem trata os seus dados",
        paragraphs: [
          `A controladora dos dados é a agência ${agencyId(s)}. ${platform(c).charAt(0).toUpperCase()}${platform(c).slice(1)} atua como operadora: hospeda a loja, processa os pagamentos e envia os e-mails em nome da agência.`,
        ],
      },
      {
        title: "2. Quais dados coletamos",
        paragraphs: ["Somente o necessário para vender e prestar os serviços:"],
        list: [
          "identificação e contato: nome, CPF, data de nascimento, e-mail e telefone;",
          "dados dos viajantes exigidos pelos fornecedores (nome, idade de crianças, documento quando o serviço pede);",
          "dados da compra e do pagamento (o cartão é processado pelo meio de pagamento, sem que a loja guarde o número completo);",
          "dados de navegação: endereço IP, navegador, páginas acessadas e cookies.",
        ],
      },
      {
        title: "3. Para que usamos e com qual base legal",
        paragraphs: [],
        list: [
          "fazer e acompanhar as reservas, enviar vouchers e prestar atendimento (execução de contrato);",
          "emitir notas fiscais e cumprir obrigações legais e regulatórias (obrigação legal);",
          "prevenir fraudes, proteger as contas e lembrar você de um carrinho não finalizado (legítimo interesse);",
          "medir audiência e anúncios com cookies de análise e marketing, só se você aceitar (consentimento).",
        ],
      },
      {
        title: "4. Com quem compartilhamos",
        paragraphs: ["Nunca vendemos os seus dados. Compartilhamos apenas o necessário com:"],
        list: [
          "os fornecedores de cada serviço comprado (hotel, administradora, operadora, parque), para emitir a reserva;",
          "o meio de pagamento (por exemplo, PayPal) e instituições financeiras, para processar a cobrança;",
          "provedores de tecnologia que operam a loja (hospedagem, banco de dados e envio de e-mails);",
          ...(s.hasTracking ? ["Meta (Facebook/Instagram) e Google, para medir anúncios e audiência, apenas com o seu consentimento;"] : []),
          ...(s.hasServerConversions
            ? ["Meta, quando uma compra é confirmada e você aceitou os cookies de marketing: valor da compra e dados de contato protegidos por criptografia irreversível (hash), para medir os anúncios;"]
            : []),
          "autoridades públicas, quando a lei exigir.",
        ],
      },
      {
        title: "5. Transferência internacional",
        paragraphs: ["Quando o serviço é no exterior (por exemplo, um hotel em outro país), os dados necessários para a reserva são enviados ao fornecedor desse país, para cumprir o contrato que você fez (art. 33 da LGPD)."],
      },
      {
        title: "6. Por quanto tempo guardamos",
        paragraphs: [
          "Os dados da conta ficam guardados enquanto ela existir. Os dados dos pedidos ficam guardados por pelo menos 5 anos, por obrigação fiscal e para a defesa em eventuais processos, mesmo que a conta seja excluída.",
        ],
      },
      {
        title: "7. Os seus direitos",
        paragraphs: [
          "Você pode pedir a confirmação e o acesso aos seus dados, a correção, a portabilidade, a exclusão e revogar o consentimento a qualquer momento.",
          `Em “Minha conta” você baixa uma cópia dos seus dados e pode excluir a conta. Para os demais pedidos, escreva para ${dpo ?? "a agência"}.`,
        ],
      },
      {
        title: "8. Cookies",
        paragraphs: [
          "Cookies essenciais mantêm o login e o carrinho funcionando e não podem ser desligados.",
          s.hasTracking
            ? "Cookies de análise e marketing (Meta Pixel e Google Analytics) só são usados se você aceitar no aviso de cookies. Você pode mudar a escolha em “Preferências de cookies”, no rodapé."
            : "Esta loja não usa cookies de análise ou de marketing.",
        ],
      },
      {
        title: "9. Segurança",
        paragraphs: ["A conexão com a loja é cifrada (HTTPS), as senhas são guardadas apenas como código irreversível e o acesso aos dados é restrito a quem precisa para o atendimento."],
      },
      { title: "10. Contato do encarregado", paragraphs: [`Dúvidas sobre privacidade: ${dpo ?? contactLine(s)}.`] },
    ],
  };
}

export function cancellationPolicy(s: LegalStore, rules?: CancellationRules | null): LegalDoc {
  const tiers = cancellationTiers(rules);
  return {
    title: "Cancelamento e reembolso",
    intro: "Estas regras valem para as casas de temporada reservadas nesta loja. A condição da sua reserva também aparece antes do pagamento, no checkout, e fica registrada no voucher.",
    sections: [
      {
        title: "1. Como pedir o cancelamento",
        paragraphs: [
          `Fale com a ${s.name} por ${contactLine(s)}, com o número do pedido e o nome de quem fez a reserva. O pedido vale a partir do dia em que a agência recebe a sua mensagem, e você recebe a confirmação por escrito.`,
        ],
      },
      {
        title: "2. Prazos e valores devolvidos",
        paragraphs: tiers.length
          ? ["O valor devolvido depende de quantos dias faltam para o check-in:"]
          : ["O valor devolvido segue a condição mostrada no checkout, antes do pagamento, e registrada no seu voucher. Se a sua reserva aparece como não reembolsável, não há devolução depois da confirmação, salvo nos casos previstos em lei."],
        ...(tiers.length ? { list: tiers.map((t) => `${t.when}: ${t.what}.`) } : {}),
      },
      {
        title: "3. Desistência da compra",
        paragraphs: [
          "Compras feitas pela internet têm direito de desistência em até 7 dias da compra (art. 49 do Código de Defesa do Consumidor). A agência atende esses pedidos conforme a legislação aplicável aos serviços turísticos e às regras informadas na compra.",
        ],
      },
      {
        title: "4. Não comparecimento e saída antecipada",
        paragraphs: [
          "Se o grupo não chegar no dia do check-in e não avisar (no-show), a reserva é considerada utilizada e não há reembolso. Vai se atrasar? Avise a agência para manter a casa reservada.",
          "Quem sai antes da data de check-out não recebe de volta as noites não usadas. Também não há reembolso por clima, mudança de voo ou problemas com documentos e vistos.",
        ],
      },
      {
        title: "5. Alteração de datas",
        paragraphs: [
          "A mudança de datas depende da disponibilidade da casa e da antecedência do pedido. Se as novas datas tiverem outro preço, a diferença é informada antes da confirmação. Sem disponibilidade, o pedido segue as regras de cancelamento acima.",
        ],
      },
      {
        title: "6. Como e quando o dinheiro volta",
        paragraphs: ["O reembolso é feito pelo mesmo meio de pagamento, depois da confirmação do cancelamento:"],
        list: ["Pix: transferência para a conta de quem pagou;", "cartão de crédito: estorno na fatura, que pode aparecer em até duas faturas, conforme o banco emissor."],
      },
      {
        title: "7. Se a casa for cancelada por nós",
        paragraphs: ["Se a casa ficar indisponível por um problema nosso ou da administração, a agência oferece outra casa equivalente, nas mesmas datas. Se você preferir não aceitar, o valor pago é devolvido por inteiro."],
      },
      {
        title: "8. Serviços extras",
        paragraphs: ["Aquecimento da piscina, churrasqueira, compras de mercado, transfer, ingressos e outros serviços contratados à parte têm regras próprias, informadas junto com o valor de cada um."],
      },
      ...(s.policyNotes?.trim() ? [{ title: `9. Observações da ${s.name}`, paragraphs: s.policyNotes.trim().split(/\n{2,}/) }] : []),
    ],
  };
}

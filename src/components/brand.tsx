/**
 * Marca VPO Experience. Tudo em SVG inline (vetor oficial em vpo-paths.ts) para poder animar cada parte:
 *  - a digital rosa aparece arco a arco, de dentro para fora (como uma digital sendo lida);
 *  - o "VP" é revelado por uma máscara; o "experience" sobe letra a letra.
 * As animações são só CSS (globals.css, bloco "VPO motion") e respeitam prefers-reduced-motion.
 */
import { VPO_LETTERS, VPO_PRINT, VPO_PRINT_VIEWBOX, VPO_VIEWBOX, VPO_WORD } from "./vpo-paths";

export const VPO_PINK = "#EA559B";

/** Ordem dos arcos do centro para fora (índices de VPO_PRINT): a "leitura" da digital começa no miolo. */
export const PRINT_ORDER = [10, 9, 11, 2, 12, 6, 5, 1, 3, 4, 7, 0, 8];

type Tone = "light" | "dark";
const ink = (tone: Tone) => (tone === "light" ? "#FFFFFF" : "#0B0B0C");

function PrintArcs({ animate, stagger = 70, delay = 0 }: { animate?: "draw" | "pulse"; stagger?: number; delay?: number }) {
  return (
    <g fill={VPO_PINK}>
      {PRINT_ORDER.map((idx, step) => (
        <path
          key={idx}
          d={VPO_PRINT[idx]}
          className={animate === "draw" ? "vpo-arc" : animate === "pulse" ? "vpo-arc-pulse" : undefined}
          style={animate ? ({ "--i": step, "--stagger": `${stagger}ms`, "--delay": `${delay}ms` } as React.CSSProperties) : undefined}
        />
      ))}
    </g>
  );
}

/** Logo completo. `tone="light"` = texto branco (fundo escuro). `animate` toca a entrada uma vez. */
export function VpoLogo({ className = "", tone = "light", animate = false, title = "VPO Experience" }: { className?: string; tone?: Tone; animate?: boolean; title?: string }) {
  const color = ink(tone);
  return (
    <svg viewBox={VPO_VIEWBOX} className={`${animate ? "vpo-logo-anim" : ""} ${className}`} role="img" aria-label={title}>
      <title>{title}</title>
      <g fill={color} className={animate ? "vpo-letters" : undefined}>
        {VPO_LETTERS.map((d) => (
          <path key={d.slice(0, 16)} d={d} />
        ))}
      </g>
      <g fill={color}>
        {VPO_WORD.map((d, i) => (
          <path key={d.slice(0, 16)} d={d} className={animate ? "vpo-char" : undefined} style={animate ? ({ "--i": i } as React.CSSProperties) : undefined} />
        ))}
      </g>
      <PrintArcs animate={animate ? "draw" : undefined} delay={animate ? 250 : 0} />
    </svg>
  );
}

/** Só a digital (símbolo). `animate="draw"` entra uma vez; `"pulse"` fica pulsando (carregamento). */
export function VpoPrint({ className = "", animate, stagger, delay, title }: { className?: string; animate?: "draw" | "pulse"; stagger?: number; delay?: number; title?: string }) {
  return (
    <svg viewBox={VPO_PRINT_VIEWBOX} className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <PrintArcs animate={animate} stagger={stagger} delay={delay} />
    </svg>
  );
}

/**
 * Digital em traço fino (o contorno de cada arco), para marca d'água grande atrás de blocos escuros.
 * Os arcos se desenham do centro para fora e depois a digital gira bem devagar (CSS: .vpo-print-lines).
 */
export function VpoPrintLines({ className = "", color = "#FFFFFF", opacity = 0.2 }: { className?: string; color?: string; opacity?: number }) {
  return (
    <svg viewBox={VPO_PRINT_VIEWBOX} className={`vpo-print-lines ${className}`} aria-hidden>
      <g fill="none" stroke={color} strokeOpacity={opacity} strokeWidth={1} vectorEffect="non-scaling-stroke">
        {PRINT_ORDER.map((idx, step) => (
          <path key={idx} d={VPO_PRINT[idx]} pathLength={1} vectorEffect="non-scaling-stroke" style={{ "--i": step } as React.CSSProperties} />
        ))}
      </g>
    </svg>
  );
}

/** Carregamento com a digital: os arcos acendem do centro para fora, em loop. */
export function PrintLoader({ label = "Carregando", className = "h-16 w-16" }: { label?: string; className?: string }) {
  return (
    <span role="status" className="inline-flex flex-col items-center gap-4">
      <VpoPrint animate="pulse" className={className} />
      <span className="sr-only">{label}</span>
    </span>
  );
}

import { useId } from "react";
import { miolo } from "@/game/brasao";
import type { Brasao as B } from "@/sim/social/tipos";

// o desenho está em game/brasao.ts, que também faz a placa em cima da cabeça
export function Brasao({ b, size = 48, label }: { b: B; size?: number; label?: string }) {
  const id = useId().replace(/:/g, "");
  return <svg className="brasao" width={size} height={size * 1.1} viewBox="0 0 100 110" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} dangerouslySetInnerHTML={{ __html: miolo(b, id) }} />;
}

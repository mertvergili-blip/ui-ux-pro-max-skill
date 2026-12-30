"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { buildDnaGraph, type DnaNode } from "@/lib/dna-data";
import { createSimNodes, layoutDnaGraph, resolveLabelCollisions, stepDnaSimulation } from "@/lib/dna-layout";
import { Waypoints } from "lucide-react";
import { Button, Empty } from "@/components/ui";

const W = 900;
const H = 560;
const radius = (n: { category: DnaNode["category"] }) => (n.category === "collection" ? 22 : 14);
const fontSize = () => 17;

export function MapTab() {
  const projects = useStore((s) => s.collections);
  const materials = useStore((s) => s.materials);
  const entries = useStore((s) => s.journalEntries);
  const openProject = useStore((s) => s.openProject);
  const graph = useMemo(() => buildDnaGraph(projects, materials, entries), [projects, materials, entries]);
  const start = useMemo(() => layoutDnaGraph(graph.nodes, graph.edges, W, H), [graph]);

  const svg = useRef<SVGSVGElement>(null);
  const nodeEls = useRef(new Map<string, SVGGElement>());
  const lineEls = useRef(new Map<number, SVGLineElement>());
  const drag = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  // Positions are written straight to the DOM each frame; React only owns
  // which nodes exist and which one is selected.
  useEffect(() => {
    const nodes = createSimNodes(start);
    const labels = new Map(start.map((n) => [n.id, { ox: 0, oy: 0 }]));
    let raf = 0;
    const tick = () => {
      const held = drag.current?.moved ? drag.current : null;
      if (held) {
        const n = nodes.get(held.id);
        if (n) Object.assign(n, { x: held.x, y: held.y, vx: 0, vy: 0 });
      }
      stepDnaSimulation(nodes, graph.edges, W, H, held?.id ?? null);
      resolveLabelCollisions(Array.from(nodes.values()), labels, radius, fontSize);
      nodes.forEach((n, id) => nodeEls.current.get(id)?.setAttribute("transform", `translate(${n.x} ${n.y})`));
      graph.edges.forEach((e, i) => {
        const a = nodes.get(e.from);
        const b = nodes.get(e.to);
        const el = lineEls.current.get(i);
        if (!a || !b || !el) return;
        el.setAttribute("x1", String(a.x));
        el.setAttribute("y1", String(a.y));
        el.setAttribute("x2", String(b.x));
        el.setAttribute("y2", String(b.y));
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [graph, start]);

  if (graph.nodes.length === 0) {
    return <Empty icon={<Waypoints size={52} strokeWidth={1.3} />} title="Haritada proje yok" />;
  }

  const linked = new Set(
    graph.edges.flatMap((e) => (e.from === selected ? [e.to] : e.to === selected ? [e.from] : []))
  );
  const current = graph.nodes.find((n) => n.id === selected);
  const look = (n: DnaNode) => {
    if (n.category === "collection") {
      const p = projects.find((c) => `col-${c.id}` === n.id);
      return { fill: p?.accent ?? "var(--label)", image: p?.images?.[0]?.dataUrl };
    }
    const m = materials.find((x) => `mat-${x.id}` === n.id);
    return { fill: n.color ?? "var(--label-3)", image: m?.imageUrl };
  };

  const move = (e: React.PointerEvent) => {
    const ctm = svg.current?.getScreenCTM();
    if (!drag.current || !ctm) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    if (Math.hypot(p.x - drag.current.x, p.y - drag.current.y) > 5) drag.current.moved = true;
    if (drag.current.moved) {
      drag.current.x = Math.max(30, Math.min(W - 30, p.x));
      drag.current.y = Math.max(30, Math.min(H - 30, p.y));
    }
  };

  return (
    <>
      <div className="sheet overflow-hidden">
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full max-sm:min-h-[340px]" preserveAspectRatio="xMidYMid slice">
          {graph.edges.map((e, i) => (
            <line
              key={i}
              ref={(el) => { if (el) lineEls.current.set(i, el); }}
              stroke="var(--label)"
              strokeOpacity={!selected || e.from === selected || e.to === selected ? 0.8 : 0.15}
              strokeWidth={1.5}
              strokeDasharray="1 7"
              strokeLinecap="round"
            />
          ))}
          {start.map((n) => {
            const { fill, image } = look(n);
            const r = radius(n);
            const dim = selected && n.id !== selected && !linked.has(n.id);
            return (
              <g
                key={n.id}
                ref={(el) => { if (el) nodeEls.current.set(n.id, el); }}
                transform={`translate(${n.x} ${n.y})`}
                role="button"
                tabIndex={0}
                aria-label={n.label}
                aria-pressed={selected === n.id}
                opacity={dim ? 0.25 : 1}
                className="cursor-grab touch-none active:cursor-grabbing"
                onKeyDown={(e) => e.key === "Enter" && setSelected(n.id)}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const ctm = svg.current!.getScreenCTM()!;
                  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
                  drag.current = { id: n.id, x: p.x, y: p.y, moved: false };
                }}
                onPointerMove={move}
                onPointerUp={() => {
                  if (drag.current && !drag.current.moved) setSelected((s) => (s === n.id ? null : n.id));
                  drag.current = null;
                }}
                onPointerCancel={() => { drag.current = null; }}
              >
                <circle r={r + 12} fill="transparent" />
                <circle r={r + 14} fill={fill} opacity={0.22} />
                <circle r={r} fill={fill} />
                {image && (
                  <image href={image} x={-r} y={-r} width={r * 2} height={r * 2} preserveAspectRatio="xMidYMid slice" style={{ clipPath: "circle(50%)" }} />
                )}
                <text y={-r - 20} textAnchor="middle" fontSize={17} fontWeight={n.category === "collection" ? 600 : 400} fill="var(--label)">{n.label}</text>
              </g>
            );
          })}
        </svg>
      </div>
      {current && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="font-semibold">{current.label}</p>
          <p className="text-ink-2">{graph.nodes.filter((n) => linked.has(n.id)).map((n) => n.label).join(", ") || "Bağlantısı yok"}</p>
          {current.category === "collection" && <Button onClick={() => openProject(current.id.slice(4))}>Projeyi aç</Button>}
        </div>
      )}
    </>
  );
}

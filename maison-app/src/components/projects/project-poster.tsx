"use client";

import { useStore, type CollectionFolder } from "@/lib/store";
import { Button, Dialog } from "@/components/ui";

export function ProjectPoster({ project, onClose }: { project: CollectionFolder; onClose: () => void }) {
  const materials = useStore((s) => s.materials).filter((m) => m.linkedCollectionIds?.includes(project.id));
  const [hero, ...rest] = project.images ?? [];

  return (
    <Dialog title="Poster" onClose={onClose}>
      <div id="collection-poster-print" className="flex aspect-[3/4] flex-col overflow-hidden rounded-control text-white" style={{ background: project.accent, printColorAdjust: "exact" }}>
        {hero && (
          <div className="min-h-0 flex-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={hero.dataUrl} alt="" className="h-full w-full object-cover" />
          </div>
        )}
        {rest.length > 0 && (
          <div className="grid grid-cols-4">
            {rest.slice(0, 4).map((img) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={img.id} src={img.dataUrl} alt="" className="aspect-square w-full object-cover" />
            ))}
          </div>
        )}
        <div className="mt-auto p-6">
          <p className="text-[34px] font-semibold leading-[1.05] tracking-[-0.02em]">{project.name}</p>
          {project.sub && <p className="mt-2">{project.sub}</p>}
          {materials.length > 0 && <p className="mt-3 text-[15px]">{materials.map((m) => m.name).join(", ")}</p>}
        </div>
      </div>
      <Button variant="primary" onClick={() => window.print()} className="mt-4 w-full">Yazdır veya PDF kaydet</Button>
    </Dialog>
  );
}

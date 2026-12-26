"use client";

import { useMemo, useState } from "react";
import { Cover, PressButton, Sheet } from "@/components/admin/AdminMotionPrimitives";

export interface CatalogGameItem {
  id: string;
  title: string;
  genre?: string | string[] | null;
  platform?: string | null;
  cover_url?: string | null;
}

function formatGenre(raw: string | string[] | null | undefined): string {
  if (!raw) return "Game";
  if (Array.isArray(raw)) return raw.filter(Boolean).join(" · ") || "Game";
  // Split mashed strings like "AksiRPG" or comma/slash-separated strings
  const cleaned = String(raw)
    .replace(/([a-z])([A-Z])/g, "$1 · $2")
    .split(/[,/|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return cleaned.join(" · ") || "Game";
}

function guessCoverFromTitle(title: string, explicit?: string | null): string | null {
  if (explicit) return explicit;
  const t = title.toLowerCase();
  if (t.includes("fc 25") || t.includes("fifa")) return "/covers/fc-25.webp";
  if (t.includes("gta")) return "/covers/gta-vi.webp";
  if (t.includes("tekken")) return "/covers/tekken-8.webp";
  if (t.includes("spider")) return "/covers/spiderman-2.webp";
  if (t.includes("wukong")) return "/covers/wukong.webp";
  if (t.includes("it takes")) return "/covers/it-takes-two.webp";
  return null;
}

export function AdminGameCatalog({
  games,
  onSaveNotice,
}: {
  games: CatalogGameItem[];
  onSaveNotice: (msg: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [genreFilter, setGenreFilter] = useState("all");
  const [platformFilter, setPlatformFilter] = useState("all");
  const [selected, setSelected] = useState<CatalogGameItem | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [formTitle, setFormTitle] = useState("");
  const [formGenre, setFormGenre] = useState("");
  const [formPlatform, setFormPlatform] = useState("PS5");
  const [formCover, setFormCover] = useState("");

  const normalized = useMemo(
    () =>
      games.map((g) => ({
        ...g,
        genreLabel: formatGenre(g.genre),
        coverResolved: guessCoverFromTitle(g.title, g.cover_url),
        platformLabel: g.platform || "PS5 / PS4",
      })),
    [games]
  );

  const allGenres = useMemo(() => {
    const set = new Set<string>();
    for (const g of normalized) {
      for (const part of g.genreLabel.split(" · ")) {
        if (part) set.add(part.trim());
      }
    }
    return Array.from(set).sort();
  }, [normalized]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return normalized.filter((g) => {
      if (q && !`${g.title} ${g.genreLabel}`.toLowerCase().includes(q)) return false;
      if (genreFilter !== "all" && !g.genreLabel.toLowerCase().includes(genreFilter.toLowerCase())) {
        return false;
      }
      if (
        platformFilter !== "all" &&
        !g.platformLabel.toLowerCase().includes(platformFilter.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [normalized, query, genreFilter, platformFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#232A38] pb-4">
        <div className="flex items-baseline gap-2.5">
          <h1 className="font-display text-[28px] font-bold text-white">Katalog Game</h1>
          <span className="font-mono text-sm text-[#8B93A3]">{filtered.length}</span>
        </div>

        <PressButton
          type="button"
          onClick={() => {
            setFormTitle("");
            setFormGenre("");
            setFormPlatform("PS5");
            setFormCover("");
            setAddOpen(true);
          }}
          className="h-9 rounded-full bg-[#CFE8FF] px-4 text-xs font-extrabold text-[#0B0F17]"
        >
          + Tambah Game
        </PressButton>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari judul atau genre..."
          className="h-9 w-full rounded-full bg-[#121722] px-4 text-xs text-white placeholder:text-[#8B93A3] outline-none sm:w-64"
        />

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
          {["all", "PS5", "PS4", "Board"].map((p) => (
            <PressButton
              key={p}
              type="button"
              onClick={() => setPlatformFilter(p)}
              className={`h-9 shrink-0 rounded-full px-3.5 text-xs font-bold ${
                platformFilter === p
                  ? "bg-[#38BDF8]/15 text-[#38BDF8]"
                  : "bg-[#121722] text-[#8B93A3] hover:text-white"
              }`}
            >
              {p === "all" ? "Semua jenis" : p}
            </PressButton>
          ))}
        </div>

        {allGenres.length > 0 && (
          <select
            aria-label="Filter genre"
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            className="h-9 rounded-full bg-[#121722] px-3.5 text-xs font-semibold text-white outline-none"
          >
            <option value="all">Semua genre</option>
            {allGenres.map((gr) => (
              <option key={gr} value={gr}>
                {gr}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Vertical Cover Grid: 6 cols PC, 3 cols HP (NO box/border!) */}
      {filtered.length === 0 ? (
        <p className="py-12 text-center text-sm text-[#8B93A3]">
          Tidak ada game yang cocok dengan pencarian.
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {filtered.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setSelected(g);
                setFormTitle(g.title);
                setFormGenre(g.genreLabel);
                setFormPlatform(g.platformLabel);
                setFormCover(g.coverResolved ?? "");
              }}
              className="group cursor-pointer text-left outline-none transition-transform duration-150 active:scale-[0.96]"
            >
              <Cover src={g.coverResolved} alt={g.title} />
              <p className="mt-2 truncate text-[13px] font-bold text-white">{g.title}</p>
              <p className="truncate text-[11px] text-[#8B93A3]">{g.genreLabel}</p>
            </button>
          ))}
        </div>
      )}

      {/* Detail / Edit Sheet (420px PC, bottom sheet HP) */}
      <Sheet
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Detail Game"
      >
        {selected && (
          <div className="space-y-4">
            <div className="mx-auto w-36">
              <Cover src={formCover || null} alt={formTitle || selected.title} />
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-[#8B93A3]">Judul Game</label>
                <input
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="h-10 w-full rounded-xl bg-[#0B0F17] px-3 text-white outline-none focus:ring-1 focus:ring-[#38BDF8]"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#8B93A3]">Genre (pisahkan koma)</label>
                <input
                  value={formGenre}
                  onChange={(e) => setFormGenre(e.target.value)}
                  className="h-10 w-full rounded-xl bg-[#0B0F17] px-3 text-white outline-none focus:ring-1 focus:ring-[#38BDF8]"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-[#8B93A3]">URL Gambar (WebP)</label>
                <input
                  value={formCover}
                  onChange={(e) => setFormCover(e.target.value)}
                  placeholder="/covers/nama-game.webp"
                  className="h-10 w-full rounded-xl bg-[#0B0F17] px-3 font-mono text-white outline-none focus:ring-1 focus:ring-[#38BDF8]"
                />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <PressButton
                type="button"
                onClick={() => {
                  onSaveNotice(`Perubahan "${formTitle}" disimpan di tampilan.`);
                  setSelected(null);
                }}
                className="h-10 flex-1 rounded-full bg-[#CFE8FF] text-xs font-extrabold text-[#0B0F17]"
              >
                Simpan
              </PressButton>
              <PressButton
                type="button"
                onClick={() => {
                  onSaveNotice(`"${selected.title}" disembunyikan dari tampilan.`);
                  setSelected(null);
                }}
                className="h-10 rounded-full bg-[#F87171]/15 px-4 text-xs font-bold text-[#F87171]"
              >
                Sembunyikan
              </PressButton>
            </div>
          </div>
        )}
      </Sheet>

      {/* Add Game Sheet */}
      <Sheet open={addOpen} onClose={() => setAddOpen(false)} title="Tambah Game Baru">
        <div className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-bold text-[#8B93A3]">Judul Game</label>
            <input
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="Contoh: EA SPORTS FC 26"
              className="h-10 w-full rounded-xl bg-[#0B0F17] px-3 text-white outline-none focus:ring-1 focus:ring-[#38BDF8]"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#8B93A3]">Genre</label>
            <input
              value={formGenre}
              onChange={(e) => setFormGenre(e.target.value)}
              placeholder="Olahraga, Multiplayer"
              className="h-10 w-full rounded-xl bg-[#0B0F17] px-3 text-white outline-none focus:ring-1 focus:ring-[#38BDF8]"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#8B93A3]">Jenis</label>
            <select
              value={formPlatform}
              onChange={(e) => setFormPlatform(e.target.value)}
              className="h-10 w-full rounded-xl bg-[#0B0F17] px-3 text-white outline-none"
            >
              <option value="PS5">PS5</option>
              <option value="PS4">PS4</option>
              <option value="Board">Board</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#8B93A3]">URL Sampul WebP</label>
            <input
              value={formCover}
              onChange={(e) => setFormCover(e.target.value)}
              placeholder="/covers/..."
              className="h-10 w-full rounded-xl bg-[#0B0F17] px-3 font-mono text-white outline-none focus:ring-1 focus:ring-[#38BDF8]"
            />
          </div>
          <PressButton
            type="button"
            disabled={!formTitle.trim()}
            onClick={() => {
              onSaveNotice(`Game "${formTitle}" ditambahkan ke antrean simpan server.`);
              setAddOpen(false);
            }}
            className="mt-2 h-10 w-full rounded-full bg-[#CFE8FF] text-xs font-extrabold text-[#0B0F17] disabled:opacity-40"
          >
            Simpan Game
          </PressButton>
        </div>
      </Sheet>
    </div>
  );
}

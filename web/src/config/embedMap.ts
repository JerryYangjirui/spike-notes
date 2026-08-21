import type { EmbedDescriptor, EmbedProvider } from '../types/embed';

/**
 * Embed mapping config.
 *
 * Parses the `lab` / `viz` annotation strings (e.g. `PhET「States of Matter」「Diffusion」`)
 * into structured {@link EmbedDescriptor}s used by LabSection / VizSection.
 */

const PROVIDER_KEYWORDS: { kw: string; provider: EmbedProvider }[] = [
  { kw: 'PhET', provider: 'phet' },
  { kw: 'GeoGebra', provider: 'geogebra' },
  { kw: '3Dmol', provider: '3dmol' },
  { kw: 'Ptable', provider: 'ptable' },
];

const BRACKET_RE = /「([^」]+)」/g;

/** Convert a sim title to a kebab-case slug. */
const kebab = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[()（）]/g, '')
    .replace(/[^a-z0-9一-龥]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Deterministic PhET embed URL from a sim name. */
export const phetUrl = (name: string): string => {
  const slug = kebab(name);
  return `https://phet.colorado.edu/sims/html/${slug}/latest/${slug}_all.html?locale=zh_CN`;
};

/**
 * Manual overrides — supply a real `url` to upgrade a GeoGebra / 3Dmol /
 * external embed from a placeholder external link into a true inline iframe.
 *
 * ── Key naming rules ──────────────────────────────────────────────────────
 * Either form is matched (see makeDescriptor):
 *   1. `${provider}:${kebab(title)}` — the key resolveEmbeds computes from the
 *      「」text, e.g. GeoGebra「二次函数图像」 → "geogebra:二次函数图像".
 *      `kebab()` lowercases, strips (), and keeps CJK, collapsing spaces to "-".
 *   2. The raw title string inside 「」, e.g. "二次函数图像" or "Water".
 * The override lookup order is: EMBED_OVERRIDES[key] ?? EMBED_OVERRIDES[title].
 *
 * ── Where to get the IDs ──────────────────────────────────────────────────
 * • GeoGebra: open the material → "Share" → "Embed" → copy the `id/XXXX` segment
 *   from the iframe code, then use the form below.
 * • 3Dmol: any embeddable viewer URL (e.g. `https://3dmol.org/viewer.html?pdb=<ID>`
 *   or `?url=<model-url>&type=pdb`) — see https://3dmol.org/doc/embed.html.
 *
 * ── How to add a new entry ────────────────────────────────────────────────
 *   'geogebra:你的标题': { url: 'https://www.geogebra.org/material/iframe/id/<ID>/width/800/height/600/border/888888' },
 * Providing `url` is enough; `status` is promoted to 'mapped' automatically.
 * Optional `fallbackUrl` overrides the failure/timeout external link.
 *
 * ⚠️ 下方所有 ID 均为示意占位（REPLACE_WITH_REAL_ID）。部署前必须到
 *    geogebra.org / 3dmol.org 取真实 ID 替换，否则会加载失败并回退外链。
 */
export const EMBED_OVERRIDES: Record<string, Partial<EmbedDescriptor>> = {
  // ── GeoGebra（数学 / 物理）── 真实 material ID 已取自 geogebra.org/m/<id>，URL 为 /m/<id>
  'geogebra:二次函数图像': {
    url: 'https://www.geogebra.org/m/awfMHkGp',
    fallbackUrl: 'https://www.geogebra.org/m/awfMHkGp',
  },
  'geogebra:factorise': {
    url: 'https://www.geogebra.org/m/kuvwx9m9',
    fallbackUrl: 'https://www.geogebra.org/m/kuvwx9m9',
  },
  'Factorise': {
    url: 'https://www.geogebra.org/m/kuvwx9m9',
    fallbackUrl: 'https://www.geogebra.org/m/kuvwx9m9',
  },
  'geogebra:三角函数的图像': {
    url: 'https://www.geogebra.org/m/KeZaaYvj',
    fallbackUrl: 'https://www.geogebra.org/m/KeZaaYvj',
  },
  'geogebra:抛体运动': {
    url: 'https://www.geogebra.org/m/hUuVuFbr',
    fallbackUrl: 'https://www.geogebra.org/m/hUuVuFbr',
  },
  'geogebra:简谐运动': {
    url: 'https://www.geogebra.org/m/HfxhvHMq',
    fallbackUrl: 'https://www.geogebra.org/m/HfxhvHMq',
  },

  // ── 3Dmol（化学分子）── 真实 PubChem CID 已填入（3dmol.org 官方支持 cid 参数）
  '3dmol:水': {
    url: 'https://3dmol.org/viewer.html?cid=962&style=stick',
    fallbackUrl: 'https://3dmol.org/viewer.html?cid=962&style=stick',
  },
  '3dmol:甲烷': {
    url: 'https://3dmol.org/viewer.html?cid=297&style=stick',
    fallbackUrl: 'https://3dmol.org/viewer.html?cid=297&style=stick',
  },
  '3dmol:二氧化碳': {
    url: 'https://3dmol.org/viewer.html?cid=280&style=stick',
    fallbackUrl: 'https://3dmol.org/viewer.html?cid=280&style=stick',
  },
  '3dmol:乙醇': {
    url: 'https://3dmol.org/viewer.html?cid=702&style=stick',
    fallbackUrl: 'https://3dmol.org/viewer.html?cid=702&style=stick',
  },
};

const isNone = (raw: string): boolean => {
  const t = raw.trim();
  return t === '' || /^无/.test(t);
};

function makeDescriptor(
  provider: EmbedProvider,
  title: string,
  fallbackTitle: string,
  idx = 0,
): EmbedDescriptor {
  const baseKey = `${provider}:${kebab(title)}`;
  const key = idx > 0 ? `${baseKey}-${idx}` : baseKey;
  const override: Partial<EmbedDescriptor> = EMBED_OVERRIDES[key] ?? EMBED_OVERRIDES[title] ?? {};

  let descriptor: EmbedDescriptor;

  if (provider === 'phet') {
    const url = phetUrl(title);
    descriptor = { key, provider, title, url, fallbackUrl: url, status: 'mapped', ...override };
  } else if (provider === 'ptable') {
    const url = 'https://ptable.com/';
    descriptor = { key, provider, title, url, fallbackUrl: url, status: 'mapped', ...override };
  } else {
    // geogebra: use the official GeoGebra Calculator as a universal inline
    // fallback so every KP with a GeoGebra annotation gets a real interactive
    // iframe (CAS + graphing + geometry) rather than a dead external link.
    // 3Dmol/external have no good universal tool → keep as external link.
    if (provider === 'geogebra') {
      const url = 'https://www.geogebra.org/calculator';
      descriptor = { key, provider, title, url, fallbackUrl: url, status: 'mapped', ...override };
    } else {
      const q = encodeURIComponent(title);
      const fallbackUrl =
        provider === '3dmol'
          ? `https://www.google.com/search?q=${q}+3d+model`
          : `https://www.google.com/search?q=${encodeURIComponent(fallbackTitle)}`;
      descriptor = { key, provider, title, fallbackUrl, status: 'placeholder', ...override };
    }
  }

  // Manual embed path: if an override supplies `url`, promote it to a real
  // iframe embed (status 'mapped') so EmbedFrame renders the inline frame
  // instead of the external-link placeholder. `fallbackUrl` falls back to the
  // supplied url so the failure button points at the same resource.
  if (override.url) {
    descriptor = {
      ...descriptor,
      url: override.url,
      status: 'mapped',
      fallbackUrl: override.fallbackUrl ?? override.url,
    };
  }

  return descriptor;
}

/**
 * Parse a `lab` / `viz` string into descriptors.
 * - "无" / "无（概念为主）" / empty → []
 * - multiple sims in one field → multiple descriptors
 * - GeoGebra / 3Dmol without an id → status 'placeholder' with an external link
 */
export function resolveEmbeds(raw: string): EmbedDescriptor[] {
  if (!raw || isNone(raw)) return [];

  const titles: string[] = [];
  let m: RegExpExecArray | null;
  BRACKET_RE.lastIndex = 0;
  while ((m = BRACKET_RE.exec(raw)) !== null) titles.push(m[1].trim());

  const providerEntry = PROVIDER_KEYWORDS.find((p) => raw.includes(p.kw));
  const provider: EmbedProvider = providerEntry ? providerEntry.provider : 'external';

  if (titles.length === 0) {
    return [makeDescriptor(provider, raw.trim(), raw.trim())];
  }
  return titles.map((title, i) => makeDescriptor(provider, title, title, i));
}

export default resolveEmbeds;

/** Interactive simulation embed descriptor. */

export type EmbedProvider = 'phet' | 'geogebra' | '3dmol' | 'ptable' | 'external';

export interface EmbedDescriptor {
  /** Stable key, e.g. "phet:states-of-matter". */
  key: string;
  provider: EmbedProvider;
  /** Display name (the text inside 「」). */
  title: string;
  /** iframe src (phet / ptable / external). */
  url?: string;
  /** GeoGebra material id (filled via EMBED_OVERRIDES). */
  materialId?: string;
  /** External link shown on load failure / placeholder. */
  fallbackUrl: string;
  status: 'mapped' | 'placeholder';
}

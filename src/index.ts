// Copyright (c) 2026 XTE Industries LLC
// SPDX-License-Identifier: MIT

export {
  VAPOR_FONT_FAMILY,
  VAPOR_THEMES,
  resolveToneColor,
  resolveToneSoftColor,
} from "./tokens.ts";
export type {
  ToneName,
  VaporThemeName,
  VaporThemeTokens,
} from "./tokens.ts";

export {
  VAPOR_ICONS,
  ICON_NAMES,
  renderIcon,
} from "./icons.ts";
export type {
  IconMode,
  IconName,
  VaporIconDefinition,
} from "./icons.ts";

export type {
  AnchorSide,
  DiagramArrow,
  DiagramCard,
  DiagramColumn,
  DiagramFooter,
  DiagramFooterItem,
  DiagramRow,
  DiagramSpec,
  DiagramInput,
  DiagramSubcard,
  RenderDiagramOptions,
} from "./types.ts";

export { renderAdaptiveSketch } from "./sketch.ts";
export type { SketchSpec, SketchItem } from "./sketch.ts";
export { renderDiagramText } from "./text.ts";
export { clippedLabels, escapeXml, renderDiagram } from "./render.ts";

export {
  CATALOG_IDS,
  CLAUDE_RESET_DIAGRAM_SPEC,
  DIAGRAM_CATALOG,
  VAPOR_BROWSER_DIAGRAM_SPEC,
  VAPOR_DIAGRAM_SPEC,
  VAPOR_MAC_DIAGRAM_SPEC,
  VAPORTOWN_AUTH_DIAGRAM_SPEC,
} from "./catalog.ts";
export type { CatalogDiagramId } from "./catalog.ts";

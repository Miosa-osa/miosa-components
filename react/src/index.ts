// Core components
export { MiosaPreview } from "./components/MiosaPreview.js";
export type { MiosaPreviewProps } from "./components/MiosaPreview.js";

export { MiosaTerminal } from "./components/MiosaTerminal.js";
export type { MiosaTerminalProps } from "./components/MiosaTerminal.js";

export { MiosaFileTree } from "./components/MiosaFileTree.js";
export type {
  MiosaFileTreeProps,
  FileNode,
} from "./components/MiosaFileTree.js";

// Optional: requires @monaco-editor/react peer dep
export { MiosaCodeEditor } from "./components/MiosaCodeEditor.js";
export type { MiosaCodeEditorProps } from "./components/MiosaCodeEditor.js";

export { MiosaUsage } from "./components/MiosaUsage.js";
export type { MiosaUsageProps } from "./components/MiosaUsage.js";

export { MiosaShareButton } from "./components/MiosaShareButton.js";
export type { MiosaShareButtonProps } from "./components/MiosaShareButton.js";

// Theme provider
export { MiosaThemeProvider } from "./components/MiosaThemeProvider.js";
export type { MiosaThemeProviderProps } from "./components/MiosaThemeProvider.js";

// Shared types
export type { Theme, MiosaBaseProps, MiosaAuth } from "./types.js";

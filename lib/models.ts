// Central place to control which real model each "JagX" tier uses.
// Change the right-hand side any time — the UI and API never need to know
// the real model ID, they only ever see "jagx-v1" / "jagx-pro".
//
// Browse available NVIDIA NIM models at https://build.nvidia.com
// (the catalog changes over time, so double check these IDs still exist).

export const MODEL_MAP = {
  "jagx-v1": {
    label: "JagX v1",
    description: "Fast, lightweight — great for quick questions and small edits.",
    nvidiaModel: "meta/llama-3.1-8b-instruct",
    temperature: 0.4,
    max_tokens: 2048,
  },
  "jagx-pro": {
    label: "JagX Pro",
    description: "Stronger reasoning — best for real coding tasks and debugging.",
    nvidiaModel: "qwen/qwen2.5-coder-32b-instruct",
    temperature: 0.2,
    max_tokens: 4096,
  },
} as const;

export type JagxModelId = keyof typeof MODEL_MAP;

export const DEFAULT_MODEL: JagxModelId = "jagx-v1";

export function isValidModelId(id: string): id is JagxModelId {
  return id in MODEL_MAP;
}

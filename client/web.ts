import { Platform } from "react-native";

// This plugin typechecks without the DOM library. Declare only what this module uses.
interface PickedFile {
  readonly name: string;
  readonly size: number;
}
declare const document: {
  createElement(tag: "input"): {
    type: string;
    accept: string;
    readonly files: { readonly length: number; item(index: number): PickedFile | null } | null;
    onchange: (() => void) | null;
    oncancel: (() => void) | null;
    click(): void;
  };
};
declare class FileReader {
  readonly result: string | null;
  readonly error: { readonly message: string } | null;
  onload: (() => void) | null;
  onerror: (() => void) | null;
  readAsDataURL(file: PickedFile): void;
}

const MAX_BYTES = 512 * 1024;
const ACCEPT = "image/png,image/jpeg,image/gif,image/webp,image/svg+xml,image/x-icon,.ico";

export const canPickFile = Platform.OS === "web";

/** Resolves null when the user closes the dialog without a file. Call it from a press handler. */
export function pickImageFile(): Promise<{ name: string; uri: string } | null> {
  if (Platform.OS !== "web") return Promise.resolve(null);
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ACCEPT;
    input.oncancel = () => resolve(null);
    input.onchange = () => {
      const file = input.files?.item(0) ?? null;
      if (file === null) return resolve(null);
      if (file.size > MAX_BYTES) return reject(new Error(`${file.name} is larger than 512 KB`));
      const reader = new FileReader();
      reader.onload = () => resolve({ name: file.name, uri: String(reader.result) });
      reader.onerror = () => reject(new Error(reader.error?.message ?? `Could not read ${file.name}`));
      reader.readAsDataURL(file);
    };
    input.click();
  });
}

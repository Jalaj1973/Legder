import { fitReceipt } from "./receiptPhoto";
import { createWorker } from "tesseract.js";
export async function scan(camera: boolean) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  if (camera) input.capture = "environment";
  const file = await new Promise<File | null>((resolve) => {
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
  if (!file) return null;
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const root = location.origin + "/ocr";
  const worker = await createWorker("eng", 1, {
    workerPath: root + "/worker.min.js",
    corePath: root + "/tesseract-core-lstm.wasm.js",
    langPath: root,
    workerBlobURL: false,
  });
  try {
    const { data } = await worker.recognize(canvas);
    const photo = await fitReceipt(async (edge, quality) => {
      const ratio = Math.min(1, edge / Math.max(canvas.width, canvas.height));
      if (ratio === 1) return canvas.toDataURL("image/jpeg", quality);
      const output = document.createElement("canvas");
      output.width = Math.max(1, Math.round(canvas.width * ratio));
      output.height = Math.max(1, Math.round(canvas.height * ratio));
      output
        .getContext("2d")!
        .drawImage(canvas, 0, 0, output.width, output.height);
      return output.toDataURL("image/jpeg", quality);
    }).catch(() => undefined);
    return { text: data.text, photo };
  } finally {
    await worker.terminate();
  }
}
export function speak(hi: boolean): Promise<string> {
  return new Promise((resolve, reject) => {
    const w = window as any;
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Recognition) return reject(Error("Speech unavailable"));
    const mic = new Recognition();
    mic.lang = hi ? "hi-IN" : "en-IN";
    mic.onresult = (e: any) => resolve(e.results[0][0].transcript);
    mic.onerror = mic.onend = () => reject(Error("No speech"));
    mic.start();
  });
}

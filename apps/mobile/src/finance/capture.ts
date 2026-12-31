import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { File } from "expo-file-system";
import { fitReceipt, jpegPrefix } from "./receiptPhoto";
import * as Picker from "expo-image-picker";
import OCR from "@react-native-ml-kit/text-recognition";
import { ExpoSpeechRecognitionModule as mic } from "expo-speech-recognition";
export async function scan(camera: boolean, attachOnly = false) {
  if (camera && !(await Picker.requestCameraPermissionsAsync()).granted)
    throw Error("Camera denied");
  const result = await (
    camera ? Picker.launchCameraAsync : Picker.launchImageLibraryAsync
  )({ quality: 1 });
  const image = result.assets?.[0];
  if (!image) return null;
  const text = attachOnly ? "" : (await OCR.recognize(image.uri)).text;
  try {
    const context = ImageManipulator.manipulate(image.uri);
    try {
      let longest = Math.max(image.width, image.height);
      const photo = await fitReceipt(async (edge, compress) => {
        if (longest > edge) {
          context.resize(
            image.width >= image.height ? { width: edge } : { height: edge },
          );
          longest = edge;
        }
        const rendered = await context.renderAsync();
        try {
          const result = await rendered.saveAsync({
            format: SaveFormat.JPEG,
            compress,
            base64: true,
          });
          try {
            return result.base64 ? jpegPrefix + result.base64 : undefined;
          } finally {
            // Only remove the temporary JPEG created by saveAsync.
            if (result.uri !== image.uri) {
              try {
                new File(result.uri).delete();
              } catch {
                /* Cache cleanup is best effort. */
              }
            }
          }
        } finally {
          rendered.release();
        }
      });
      return { text, photo };
    } finally {
      context.release();
    }
  } catch {
    // Preserve the OCR result even if image conversion fails.
    return { text, photo: undefined };
  }
}
export async function speak(hi: boolean) {
  if (!(await mic.requestPermissionsAsync()).granted)
    throw Error("Permission denied");
  return new Promise<string>((resolve, reject) => {
    const result = mic.addListener("result", (e) => {
      if (e.isFinal && e.results[0]) resolve(e.results[0].transcript);
    });
    const err = mic.addListener("error", () => reject(Error("Speech error")));
    const end = mic.addListener("end", () => {
      result.remove();
      err.remove();
      end.remove();
      reject(Error("No speech"));
    });
    mic.start({ lang: hi ? "hi-IN" : "en-IN" });
  });
}

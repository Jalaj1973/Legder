import * as Picker from "expo-image-picker";
import OCR from "@react-native-ml-kit/text-recognition";
import { ExpoSpeechRecognitionModule as mic } from "expo-speech-recognition";
export async function scan(camera: boolean) {
  if (camera && !(await Picker.requestCameraPermissionsAsync()).granted)
    throw Error("Camera denied");
  const result = await (
    camera ? Picker.launchCameraAsync : Picker.launchImageLibraryAsync
  )({ base64: true, quality: 0.45 });
  const image = result.assets?.[0];
  if (!image) return null;
  const { text } = await OCR.recognize(image.uri);
  return {
    text,
    photo:
      image.base64 && image.base64.length < 349900
        ? "data:image/jpeg;base64," + image.base64
        : undefined,
  };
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

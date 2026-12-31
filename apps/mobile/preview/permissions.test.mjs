import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { transformSync } from "esbuild";
const code = transformSync(
  await readFile(new URL("../src/finance/capture.ts", import.meta.url), "utf8"),
  { loader: "ts", format: "cjs" },
).code;
function setup() {
  const calls = [],
    listeners = {};
  let granted = false;
  const photo = async () => ({
    assets: [{ uri: "file:///receipt.jpg", base64: "AAAA" }],
  });
  const modules = {
    "expo-image-picker": {
      requestCameraPermissionsAsync: async () => {
        calls.push("request camera");
        return { granted };
      },
      launchCameraAsync: () => {
        calls.push("camera");
        return photo();
      },
      launchImageLibraryAsync: () => {
        calls.push("picker");
        return photo();
      },
    },
    "@react-native-ml-kit/text-recognition": {
      recognize: async () => {
        calls.push("ocr");
        return { text: "Total 150" };
      },
    },
    "expo-speech-recognition": {
      ExpoSpeechRecognitionModule: {
        requestPermissionsAsync: async () => {
          calls.push("request microphone");
          return { granted };
        },
        addListener: (name, listener) => {
          listeners[name] = listener;
          return {
            remove() {
              delete listeners[name];
            },
          };
        },
        start: ({ lang }) => {
          calls.push(lang);
          listeners.result({
            isFinal: true,
            results: [{ transcript: "coffee" }],
          });
          listeners.end();
        },
      },
    },
  };
  const module = { exports: {} };
  runInNewContext(code, { module, require: (key) => modules[key] });
  return {
    calls,
    listeners,
    allow: (value) => (granted = value),
    ...module.exports,
  };
}
test("receipt picker needs no camera or library permission and denied camera never opens", async () => {
  const { calls, scan, allow } = setup();
  assert.deepEqual(calls, []);
  assert.equal((await scan(false)).text, "Total 150");
  assert.deepEqual(calls, ["picker", "ocr"]);
  await assert.rejects(scan(true), /Camera denied/);
  allow(true);
  assert.equal((await scan(true)).photo, "data:image/jpeg;base64,AAAA");
  allow(false);
  await assert.rejects(scan(true), /Camera denied/);
  assert.deepEqual(calls.slice(2), [
    "request camera",
    "request camera",
    "camera",
    "ocr",
    "request camera",
  ]);
});
test("voice entry rechecks permission, uses selected language and removes listeners", async () => {
  const { calls, speak, allow, listeners } = setup();
  await assert.rejects(speak(false), /Permission denied/);
  allow(true);
  assert.equal(await speak(true), "coffee");
  assert.deepEqual(listeners, {});
  allow(false);
  await assert.rejects(speak(false), /Permission denied/);
  assert.deepEqual(calls, [
    "request microphone",
    "request microphone",
    "hi-IN",
    "request microphone",
  ]);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { transformSync } from "esbuild";
const code = transformSync(
  await readFile(new URL("../src/finance/capture.ts", import.meta.url), "utf8"),
  { loader: "ts", format: "cjs" },
).code;
const helper = { exports: {} };
runInNewContext(
  transformSync(
    await readFile(
      new URL("../src/finance/receiptPhoto.ts", import.meta.url),
      "utf8",
    ),
    { loader: "ts", format: "cjs" },
  ).code,
  { module: helper },
);
function setup(sizes = [4, 4], landscape = false) {
  const resized = [],
    deleted = [];
  const calls = [],
    listeners = {};
  let granted = false;
  const photo = async () => ({
    assets: [
      {
        uri: "file:///receipt.jpg",
        width: landscape ? 4032 : 3024,
        height: landscape ? 3024 : 4032,
      },
    ],
  });
  const modules = {
    "./receiptPhoto": helper.exports,
    "expo-file-system": {
      File: class {
        constructor(uri) {
          this.uri = uri;
        }
        delete() {
          deleted.push(this.uri);
        }
      },
    },
    "expo-image-manipulator": {
      SaveFormat: { JPEG: "jpeg" },
      ImageManipulator: {
        manipulate: () => ({
          resize(options) {
            resized.push({ ...options });
          },
          renderAsync: async () => ({
            release() {},
            saveAsync: async () => ({
              uri: "file:///temporary.jpg",
              base64: "A".repeat(sizes.shift() ?? -1),
            }),
          }),
          release() {},
        }),
      },
    },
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
    resized,
    deleted,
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

test("large portrait and landscape photos shrink until the whole data URL fits", async () => {
  for (const landscape of [false, true]) {
    const { scan, resized, deleted, calls } = setup(
      [1200000, 349980, 320000],
      landscape,
    );
    const result = await scan(false);
    assert.equal(result.photo.length, 320023);
    assert.equal(result.text, "Total 150");
    assert.deepEqual(calls, ["picker", "ocr"]);
    assert.deepEqual(
      resized,
      [1800, 1536, 1280].map((n) => ({ [landscape ? "width" : "height"]: n })),
    );
    assert.deepEqual(deleted, Array(3).fill("file:///temporary.jpg"));
  }
});
test("failed compression keeps receipt text", async () => {
  const { scan } = setup([]);
  const result = await scan(false);
  assert.equal(result.text, "Total 150");
  assert.equal(result.photo, undefined);
});

test("attaching to a manual entry skips OCR and still shrinks the photo", async () => {
  const { scan, calls } = setup([700000, 2048]);
  const result = await scan(false, true);
  assert.equal(result.photo.length, 2071);
  assert.deepEqual(calls, ["picker"]);
});

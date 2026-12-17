// Transcribes public/audio/voiceover.mp3 into public/audio/voiceover.captions.json
// (word-level timings) so scenes and captions can follow the voice.
import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import {
  downloadWhisperModel,
  installWhisperCpp,
  toCaptions,
  transcribe,
} from "@remotion/install-whisper-cpp";

const to = path.join(process.cwd(), "whisper.cpp");
const model = "medium.en";
await installWhisperCpp({ to, version: "1.5.5" });
await downloadWhisperModel({ model, folder: to });

const wav = path.join(to, "voiceover-16k.wav");
execSync(
  `npx remotion ffmpeg -y -i public/audio/voiceover.mp3 -ar 16000 -ac 1 ${wav}`,
  { stdio: "ignore" },
);
const whisperCppOutput = await transcribe({
  model,
  whisperPath: to,
  whisperCppVersion: "1.5.5",
  inputPath: wav,
  tokenLevelTimestamps: true,
});
const { captions } = toCaptions({ whisperCppOutput });
fs.writeFileSync(
  "public/audio/voiceover.captions.json",
  JSON.stringify(captions, null, 2),
);
console.log(captions.map((c) => `${(c.startMs / 1000).toFixed(2)} ${c.text}`).join("\n"));

// One-time download of translation models into public/models. Usage: npm run models -- fr de
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const langs = process.argv.slice(2);
if (!langs.length) throw new Error('Name at least one language: npm run models -- fr de es it nl hi');
const files = ['config.json', 'generation_config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/encoder_model_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx'];

for (const lang of langs) {
  if (!/^[a-z]{2,3}$/.test(lang)) throw new Error(`Bad language code: ${lang}`);
  const model = `Xenova/opus-mt-en-${lang}`;
  for (const file of files) {
    const res = await fetch(`https://huggingface.co/${model}/resolve/main/${file}`);
    if (!res.ok) throw new Error(`${model}/${file}: HTTP ${res.status}`);
    const target = join('public/models', model, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, Buffer.from(await res.arrayBuffer()));
    console.log('saved', target);
  }
}

// Tra từ và lấy giọng đọc. Mỗi nguồn là một hàm; muốn thêm nguồn thì thêm hàm vào mảng SOURCES.
// Kết quả của một nguồn: null nếu không có từ, ném lỗi nếu nguồn đang hỏng.
const strip = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

async function getJson(fetch, url, headers = {}) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(6000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// Miễn phí, không cần key. Giọng thật từ Wiktionary: Mỹ, Anh, Úc (không phải từ nào cũng đủ).
async function freeDictionary({ word, fetch }) {
  const data = await getJson(fetch, `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
  if (!Array.isArray(data) || !data.length) return null;
  const phonetics = data.flatMap((e) => e.phonetics ?? []);
  return {
    ipa: strip(data.find((e) => e.phonetic)?.phonetic ?? phonetics.find((p) => p.text)?.text),
    audio: phonetics.filter((p) => p.audio).map((p) => ({
      accent: /-(us|uk|au|ca)\.mp3$/i.exec(p.audio)?.[1].toLowerCase() ?? "other",
      url: p.audio.startsWith("//") ? "https:" + p.audio : p.audio,
      source: "Wiktionary",
    })),
    meanings: data.flatMap((e) => e.meanings ?? []).flatMap((m) => (m.definitions ?? []).slice(0, 2).map((d) => ({
      pos: strip(m.partOfSpeech), definition: strip(d.definition), example: strip(d.example) }))),
  };
}

// Key miễn phí cho mục đích phi thương mại. Giọng Mỹ thu âm chuẩn.
export function mwAudioUrl(file) {
  const dir = file.startsWith("bix") ? "bix" : file.startsWith("gg") ? "gg" : /^[^a-z]/i.test(file) ? "number" : file[0];
  return `https://media.merriam-webster.com/audio/prons/en/us/mp3/${dir}/${file}.mp3`;
}
async function merriamWebster({ word, fetch, env }) {
  if (!env.MW_LEARNERS_KEY) return null;
  const data = await getJson(fetch,
    `https://www.dictionaryapi.com/api/v3/references/learners/json/${encodeURIComponent(word)}?key=${encodeURIComponent(env.MW_LEARNERS_KEY)}`);
  // Không có từ thì họ trả về mảng gợi ý dạng chữ.
  const entries = (Array.isArray(data) ? data : [])
    .filter((e) => e?.meta?.id && e.meta.id.split(":")[0].toLowerCase() === word);
  if (!entries.length) return null;
  const prs = entries.flatMap((e) => e.hwi?.prs ?? []);
  return {
    ipa: prs.find((p) => p.ipa) ? `/${strip(prs.find((p) => p.ipa).ipa)}/` : "",
    audio: prs.filter((p) => p.sound?.audio).map((p) => ({ accent: "us", url: mwAudioUrl(p.sound.audio), source: "Merriam-Webster" })),
    meanings: entries.flatMap((e) => (e.shortdef ?? []).slice(0, 2).map((d) => ({ pos: strip(e.fl), definition: strip(d), example: "" }))),
  };
}

// Chỉ chạy khi bạn có key Oxford Dictionaries API (gói trả phí hoặc dùng thử).
async function oxford({ word, fetch, env }) {
  if (!env.OXFORD_APP_ID || !env.OXFORD_APP_KEY) return null;
  const headers = { app_id: env.OXFORD_APP_ID, app_key: env.OXFORD_APP_KEY };
  const one = async (lang, accent) => {
    const data = await getJson(fetch,
      `https://od-api.oxforddictionaries.com/api/v2/entries/${lang}/${encodeURIComponent(word)}?fields=pronunciations`, headers);
    return (data?.results ?? []).flatMap((r) => r.lexicalEntries ?? []).flatMap((l) => l.entries ?? [])
      .flatMap((e) => e.pronunciations ?? []).filter((p) => p.audioFile)
      .map((p) => ({ accent, url: p.audioFile, source: "Oxford", ipa: p.phoneticSpelling }));
  };
  const found = (await Promise.all([one("en-gb", "uk"), one("en-us", "us")])).flat();
  if (!found.length) return null;
  return { ipa: found[0].ipa ? `/${found[0].ipa}/` : "", audio: found.map(({ ipa, ...a }) => a), meanings: [] };
}

// Gợi ý nghĩa tiếng Việt. Máy dịch nên phải tự kiểm tra lại.
async function vietnamese({ word, fetch, env }) {
  const email = env.MYMEMORY_EMAIL ? `&de=${encodeURIComponent(env.MYMEMORY_EMAIL)}` : "";
  const data = await getJson(fetch, `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en%7Cvi${email}`);
  if (Number(data?.responseStatus) !== 200) throw new Error("MyMemory hết hạn mức hoặc lỗi");
  const vi = strip(data.responseData?.translatedText);
  return vi && vi.toLowerCase() !== word ? vi : "";
}

const SOURCES = [oxford, merriamWebster, freeDictionary]; // nguồn đứng trước được ưu tiên

export async function lookupOnline(args) {
  const [vi, ...results] = await Promise.allSettled([vietnamese, ...SOURCES].map((f) => f(args)));
  for (const r of [vi, ...results]) if (r.status === "rejected") console.warn("dictionary:", r.reason?.message);
  const ok = results.filter((r) => r.status === "fulfilled" && r.value).map((r) => r.value);
  const seen = new Set();
  const w = encodeURIComponent(args.word);
  return {
    // Chỉ lưu lại khi mọi nguồn đều trả lời, để lỗi tạm thời không bị nhớ mãi.
    complete: [vi, ...results].every((r) => r.status === "fulfilled"),
    data: {
      word: args.word,
      found: ok.length > 0,
      ipa: ok.find((r) => r.ipa)?.ipa ?? "",
      audio: ok.flatMap((r) => r.audio).filter((a) => !seen.has(a.url) && seen.add(a.url)),
      meanings: ok.find((r) => r.meanings.length)?.meanings.slice(0, 6) ?? [],
      vietnamese: vi.status === "fulfilled" ? vi.value : "",
      links: {
        cambridge: `https://dictionary.cambridge.org/dictionary/english/${w}`,
        oxford: `https://www.oxfordlearnersdictionaries.com/search/english/?q=${w}`,
      },
    },
  };
}

// Offline intent parser for TATA interactions.
// Preserves an injectable server-side Gemini proxy hook without requiring API keys or network calls.

const intents = [
  [/晚安|午睡|睡[覺觉吧囉啦一下了]|去睡|想睡|休息|趴下|sleep|nap/, "sleep"],
  [/起床|叫醒|別睡|不要睡|醒|早安|wake/, "wake"],
  [/逗貓|逗猫|羽毛|玩具|一起玩|玩一下|追|play|wand|feather/, "play"],
  [/握[手爪]|手手|擊掌|拍手|伸手|給我手|high five|paw/, "paw"],
  [/下巴|撓下巴|摸下巴|踩踩|踏踏|chin|knead/, "chin"],
  [/鼻[子頭]|點鼻|boop|nose/, "boop"],
  [/尾[巴吧]|搖尾|甩尾|摇尾|tail/, "tail"],
  [/耳朵|動耳|ear/, "ear"],
  [/眨|瞇|闭眼|閉眼|blink/, "blink"],
  [/喵|叫一|說話|打招呼|你好|哈囉|嗨|hello|meow/, "meow"],
  [/呼嚕|摸|撸|嚕貓|乖|好棒|背|purr|pet/, "pet"],
  [
    /蹭|抱|親|过来|過來|撒嬌|愛你|想你|陪|難過|不開心|累了|傷心|孤單|好累|hug|cuddle|rub/,
    "rub",
  ],
  [/看我|抬頭|找我|tata|塔塔|look/, "look"],
  [/停|安靜|等一下|stop/, "stop"],
];

const allowed = new Set(intents.map(([, action]) => action));

export function interpret(text, previous) {
  if (!text || typeof text !== "string") return [];
  const plan = [];
  const clauses = text
    .toLowerCase()
    .replace(/^(tata|塔塔)[，,！!\s]*/, "")
    .split(
      /[，,。！!、；;]|接著|然後|然後再|再來|再(?!(?:一)?次)|之後|最後|接下來|並且|和|跟著|then/
    );
  for (const part of clauses) {
    const phrase = part.trim();
    if (!phrase) continue;
    if (/^(不要睡|別睡|不准睡)/.test(phrase)) {
      plan.push("wake");
      continue;
    }
    if (/不要|不用|不想|別|不可以|禁止|不准/.test(phrase)) {
      plan.push("stop");
      continue;
    }
    const action = /再一次|再來一次|重複|again/.test(phrase)
      ? previous
      : intents.find(([pattern]) => pattern.test(phrase))?.[1];
    if (action) plan.push(action);
  }
  if (!plan.length && /^(tata|塔塔)[！!？?~\s]*$/i.test(text)) {
    plan.push("look");
  }
  return plan.slice(0, 5);
}

// Future Gemini adapter: inject a server-side proxy client returning action names.
// With no adapter, everything runs strictly offline in the browser.
export async function understand(text, previous, gemini) {
  const actions = interpret(text, previous);
  if (actions.length || !gemini) return actions;
  const result = await gemini(text);
  return Array.isArray(result)
    ? result.filter((a) => allowed.has(a)).slice(0, 5)
    : [];
}

export type UserEmotion = "blush" | "happy" | "sad" | "scolding" | "relaxed";

const SCOLDING_KEYWORDS = [
  "笨", "蠢", "垃圾", "废物", "闭嘴", "滚", "讨厌你",
  "气死我了", "受不了", "你有病", "没用",
];

const BLUSH_KEYWORDS = [
  "你真棒", "你好厉害", "喜欢你", "你太可爱", "你真好",
  "你真温柔", "你真聪明", "你好可爱", "你真可爱",
  "love you", "like you", "amazing", "so cute",
  "好喜欢", "真厉害", "太厉害", "好帅", "好美",
];

const SAD_KEYWORDS = [
  "难过", "伤心", "失落", "想哭", "孤独", "痛苦",
  "焦虑", "累了", "绝望", "没意义",
];

const HAPPY_KEYWORDS = [
  "开心", "高兴", "太好了", "成功",
  "哈哈", "舒服", "赢了",
];

export function detectUserEmotion(text: string): UserEmotion {
  if (SCOLDING_KEYWORDS.some((kw) => text.includes(kw))) return "scolding";
  if (BLUSH_KEYWORDS.some((kw) => text.includes(kw))) return "blush";
  if (SAD_KEYWORDS.some((kw) => text.includes(kw))) return "sad";
  if (HAPPY_KEYWORDS.some((kw) => text.includes(kw))) return "happy";
  return "relaxed";
}

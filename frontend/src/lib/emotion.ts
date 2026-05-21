export type UserEmotion = "happy" | "sad" | "scolding" | "relaxed";

const SCOLDING_KEYWORDS = [
  "笨", "蠢", "垃圾", "废物", "闭嘴", "滚", "讨厌你",
  "气死我了", "受不了", "你有病", "没用",
];

const SAD_KEYWORDS = [
  "难过", "伤心", "失落", "想哭", "孤独", "痛苦",
  "焦虑", "累了", "绝望", "没意义",
];

const HAPPY_KEYWORDS = [
  "开心", "高兴", "喜欢", "谢谢", "太好了", "成功",
  "棒", "哈哈", "爱你", "舒服", "赢了",
];

export function detectUserEmotion(text: string): UserEmotion {
  if (SCOLDING_KEYWORDS.some((kw) => text.includes(kw))) return "scolding";
  if (SAD_KEYWORDS.some((kw) => text.includes(kw))) return "sad";
  if (HAPPY_KEYWORDS.some((kw) => text.includes(kw))) return "happy";
  return "relaxed";
}

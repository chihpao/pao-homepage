import { interpret, understand } from "@/home/commands";

describe("TATA offline commands", () => {
  it("parses core Chinese and English interaction intents", () => {
    expect(interpret("握手")).toEqual(["paw"]);
    expect(interpret("蹭蹭")).toEqual(["rub"]);
    expect(interpret("逗貓棒")).toEqual(["play"]);
    expect(interpret("摸下巴")).toEqual(["chin"]);
    expect(interpret("點鼻子")).toEqual(["boop"]);
    expect(interpret("甩尾巴")).toEqual(["tail"]);
    expect(interpret("午睡")).toEqual(["sleep"]);
    expect(interpret("wake up")).toEqual(["wake"]);
  });

  it("handles chained clauses, negation, and repeat commands", () => {
    expect(interpret("TATA，先握手再蹭蹭")).toEqual(["paw", "rub"]);
    expect(interpret("不要睡")).toEqual(["wake"]);
    expect(interpret("不要動")).toEqual(["stop"]);
    expect(interpret("再一次", "chin")).toEqual(["chin"]);
    expect(interpret("TATA！")).toEqual(["look"]);
  });

  it("supports an optional Gemini proxy adapter with action whitelisting", async () => {
    const mockGemini = jest.fn(async () => ["rub", "INVALID_ACTION", "paw"]);
    expect(await understand("陪我一下不知道說什麼", "pet", mockGemini)).toEqual(
      ["rub"]
    );
    expect(mockGemini).not.toHaveBeenCalled();

    const fallback = await understand("今天天氣真不錯", "pet", mockGemini);
    expect(mockGemini).toHaveBeenCalledWith("今天天氣真不錯");
    expect(fallback).toEqual(["rub", "paw"]);
  });

  it("stays strictly offline when no Gemini adapter is injected", async () => {
    expect(await understand("xyz unknown", "pet")).toEqual([]);
  });
});

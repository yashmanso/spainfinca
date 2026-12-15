import { describe, expect, it } from "vitest";
import { classifyPushError } from "@/lib/server/git";

describe("classifyPushError", () => {
  it("recognises the upload failure from the screenshot", () => {
    expect(
      classifyPushError(
        "error: RPC failed; HTTP 400 curl 22 The requested URL returned error: 400\nsend-pack: unexpected disconnect while reading sideband packet\nfatal: the remote end hung up unexpectedly",
      ),
    ).toBe("transport");
  });
  it("recognises a push rejected because GitHub has newer commits", () => {
    expect(classifyPushError(" ! [rejected]        main -> main (fetch first)\nerror: failed to push some refs")).toBe("behind");
  });
  it("leaves other errors alone", () => {
    expect(classifyPushError("fatal: not a git repository")).toBe("other");
  });
});

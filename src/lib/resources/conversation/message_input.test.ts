import { describe, expect, it, jest } from "@jest/globals";
import type { HostAccess } from "../../host/host.js";
import { retrieveMessage } from "./message_input.js";

function fakeHost(): HostAccess {
  return {
    env: jest.fn<HostAccess["env"]>(),
    readFile: jest.fn<HostAccess["readFile"]>(async () => "file content"),
    readStdin: jest.fn<HostAccess["readStdin"]>(async () => "stdin content"),
    openEditor: jest.fn<HostAccess["openEditor"]>(async () => "editor content"),
  };
}

describe("retrieveMessage", () => {
  it("uses --message without touching the host", async () => {
    const host = fakeHost();

    await expect(
      retrieveMessage({ message: "inline content", editor: "vim" }, host),
    ).resolves.toBe("inline content");

    expect(host.env).not.toHaveBeenCalled();
    expect(host.readFile).not.toHaveBeenCalled();
    expect(host.readStdin).not.toHaveBeenCalled();
    expect(host.openEditor).not.toHaveBeenCalled();
  });

  it("reads --message-from - from stdin", async () => {
    const host = fakeHost();

    await expect(
      retrieveMessage({ "message-from": "-", editor: "vim" }, host),
    ).resolves.toBe("stdin content");

    expect(host.readStdin).toHaveBeenCalledWith("--message");
    expect(host.readFile).not.toHaveBeenCalled();
    expect(host.openEditor).not.toHaveBeenCalled();
  });

  it("reads --message-from from a file", async () => {
    const host = fakeHost();

    await expect(
      retrieveMessage(
        { "message-from": "/tmp/message.txt", editor: "vim" },
        host,
      ),
    ).resolves.toBe("file content");

    expect(host.readFile).toHaveBeenCalledWith("/tmp/message.txt", "--message");
    expect(host.readStdin).not.toHaveBeenCalled();
    expect(host.openEditor).not.toHaveBeenCalled();
  });

  it("opens the editor when neither flag is given", async () => {
    const host = fakeHost();

    await expect(retrieveMessage({ editor: "nano" }, host)).resolves.toBe(
      "editor content",
    );

    expect(host.openEditor).toHaveBeenCalledWith("nano", "--message");
    expect(host.readFile).not.toHaveBeenCalled();
    expect(host.readStdin).not.toHaveBeenCalled();
  });
});

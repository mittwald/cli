import { describe, expect, test } from "@jest/globals";
import { type HostAccess } from "../host/host.js";
import {
  parseEnvironmentVariablesFromArray,
  parseEnvironmentVariablesFromStr,
} from "./parser.js";

function fakeHost(env: Record<string, string | undefined>): HostAccess {
  return {
    env: (name) => env[name],
    readFile: async () => {
      throw new Error("unexpected readFile");
    },
    readStdin: async () => {
      throw new Error("unexpected readStdin");
    },
    openEditor: async () => {
      throw new Error("unexpected openEditor");
    },
  };
}

describe("Containerconfig handling", () => {
  describe("Config parsing", () => {
    test("call parser with simple flags", () => {
      const args = ["foo=bar", "ham=eggs"];
      const res = parseEnvironmentVariablesFromArray(args, fakeHost({}));
      expect(res).toStrictEqual({
        foo: "bar",
        ham: "eggs",
      });
    });

    test("call parser with flag containing another '='", () => {
      const args = ["extra_args=first=1 second=2 third=littlebitoflove"];
      const res = parseEnvironmentVariablesFromArray(args, fakeHost({}));
      expect(res).toStrictEqual({
        extra_args: "first=1 second=2 third=littlebitoflove",
      });
    });

    test("resolve value from source environment for KEY format", () => {
      const args = ["POSTGRES_PASSWORD"];
      const res = parseEnvironmentVariablesFromArray(
        args,
        fakeHost({ POSTGRES_PASSWORD: "butterbrot" }),
      );
      expect(res).toStrictEqual({
        POSTGRES_PASSWORD: "butterbrot",
      });
    });

    test("consult the injected host with the replacement hint for KEY format", () => {
      const calls: Array<[string, string]> = [];
      const host: HostAccess = {
        env: (name, replacedBy) => {
          calls.push([name, replacedBy]);
          return "from-host";
        },
        readFile: async () => {
          throw new Error("unexpected readFile");
        },
        readStdin: async () => {
          throw new Error("unexpected readStdin");
        },
        openEditor: async () => {
          throw new Error("unexpected openEditor");
        },
      };
      const res = parseEnvironmentVariablesFromArray(
        ["POSTGRES_PASSWORD"],
        host,
        "--input",
      );
      expect(res).toStrictEqual({
        POSTGRES_PASSWORD: "from-host",
      });
      expect(calls).toStrictEqual([
        ["POSTGRES_PASSWORD", "--input POSTGRES_PASSWORD=<value>"],
      ]);
    });

    test("throw error for KEY format when variable is not set", () => {
      const args = ["POSTGRES_PASSWORD"];
      expect(() =>
        parseEnvironmentVariablesFromArray(args, fakeHost({})),
      ).toThrow(
        "Environment variable POSTGRES_PASSWORD is not set in the caller environment.",
      );
    });

    test("throw error for empty key format", () => {
      const args = ["  "];

      expect(() =>
        parseEnvironmentVariablesFromArray(args, fakeHost({})),
      ).toThrow("Invalid environment variable format:   ");
    });

    test("remove enclosing quotes from values", () => {
      const args = ['foo="bar"', 'ham="eggs and bacon"'];
      const res = parseEnvironmentVariablesFromArray(args, fakeHost({}));
      expect(res).toStrictEqual({
        foo: "bar",
        ham: "eggs and bacon",
      });
    });

    test("preserve values with quotes in the middle", () => {
      const args = ['foo=bar"baz', 'ham=eggs"and"bacon'];
      const res = parseEnvironmentVariablesFromArray(args, fakeHost({}));
      expect(res).toStrictEqual({
        foo: 'bar"baz',
        ham: 'eggs"and"bacon',
      });
    });
  });

  describe("parseEnvironmentVariablesFromStr", () => {
    test("parse simple .env format", () => {
      const src = "foo=bar\nham=eggs";
      const res = parseEnvironmentVariablesFromStr(src);
      expect(res).toStrictEqual({
        foo: "bar",
        ham: "eggs",
      });
    });

    test("parse .env format with colon separator", () => {
      const src = "foo:bar\nham:eggs";
      const res = parseEnvironmentVariablesFromStr(src);
      expect(res).toStrictEqual({
        foo: "bar",
        ham: "eggs",
      });
    });

    test("parse .env format with empty lines", () => {
      const src = "foo=bar\n\nham=eggs\n";
      const res = parseEnvironmentVariablesFromStr(src);
      expect(res).toStrictEqual({
        foo: "bar",
        ham: "eggs",
      });
    });

    test("parse .env format with comments", () => {
      const src = "foo=bar\n# comment line\nham=eggs";
      const res = parseEnvironmentVariablesFromStr(src);
      expect(res).toStrictEqual({
        foo: "bar",
        ham: "eggs",
      });
    });

    test("parse .env format with values containing equals signs", () => {
      const src = "extra_args=first=1 second=2 third=littlebitoflove";
      const res = parseEnvironmentVariablesFromStr(src);
      expect(res).toStrictEqual({
        extra_args: "first=1 second=2 third=littlebitoflove",
      });
    });

    test("trim whitespace from keys and values", () => {
      const src = "  foo  =  bar  \n  ham  :  eggs  ";
      const res = parseEnvironmentVariablesFromStr(src);
      expect(res).toStrictEqual({
        foo: "bar",
        ham: "eggs",
      });
    });

    test("handle empty string input", () => {
      const src = "";
      const res = parseEnvironmentVariablesFromStr(src);
      expect(res).toStrictEqual({});
    });

    test("ignore lines without key-value pairs", () => {
      const src = "foo=bar\ninvalid line\nham=eggs";
      const res = parseEnvironmentVariablesFromStr(src);
      expect(res).toStrictEqual({
        foo: "bar",
        ham: "eggs",
      });
    });
  });
});

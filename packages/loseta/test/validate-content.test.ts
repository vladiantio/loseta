import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { LocalRegistrySource } from "../src/local-registry.js";
import {
  RegistryValidationError,
  validateCatalog,
  validateItemPayload
} from "../src/validate-content.js";

const registryDir = resolve(dirname(fileURLToPath(import.meta.url)), "../registry");

test("validateCatalog reports schema error paths", async () => {
  const source = new LocalRegistrySource(registryDir);
  const catalog = await source.catalog();

  assert.throws(
    () => validateCatalog({ ...catalog, schemaVersion: "1" }),
    (error: unknown) =>
      error instanceof RegistryValidationError &&
      error.errors.some((line) => line.startsWith("/schemaVersion "))
  );
});

test("validateItemPayload reports schema error paths", async () => {
  const source = new LocalRegistrySource(registryDir);
  const { item } = await source.item("button", "nova");

  assert.throws(
    () => validateItemPayload({ ...item, name: 42 }, { style: "nova" }),
    (error: unknown) =>
      error instanceof RegistryValidationError &&
      error.errors.some((line) => line.startsWith("/name "))
  );
});

test("validateItemPayload requires exactly one base and one style file", async () => {
  const source = new LocalRegistrySource(registryDir);
  const { item } = await source.item("button", "nova");
  const base = item.files.find((file) => file.role === "base");
  const style = item.files.find((file) => file.role === "style");
  assert.ok(base);
  assert.ok(style);

  for (const invalid of [
    {
      files: [
        ...item.files,
        {
          ...base,
          path: "components/button-extra.css",
          target: "components/button-extra.css"
        }
      ],
      pattern: /expected exactly one base file/
    },
    {
      files: [
        ...item.files,
        {
          ...style,
          path: "styles/nova/button-extra.css",
          target: "styles/nova/button-extra.css"
        }
      ],
      pattern: /expected exactly one nova style file/
    }
  ]) {
    assert.throws(
      () => validateItemPayload({ ...item, files: invalid.files }, { style: "nova" }),
      (error: unknown) =>
        error instanceof RegistryValidationError &&
        error.errors.some((line) => invalid.pattern.test(line))
    );
  }
});

test("validateItemPayload enforces the component layer roles", async () => {
  const source = new LocalRegistrySource(registryDir);
  const { item } = await source.item("button", "nova");
  const base = item.files.find((file) => file.role === "base");
  const style = item.files.find((file) => file.role === "style");
  assert.ok(base);
  assert.ok(style);

  assert.throws(
    () =>
      validateItemPayload(
        {
          ...item,
          files: [
            { ...base, layer: "loseta.style" },
            style
          ]
        },
        { style: "nova" }
      ),
    (error: unknown) =>
      error instanceof RegistryValidationError &&
      error.errors.some((line) =>
        line.includes("must use the loseta.components layer")
      )
  );

  assert.throws(
    () =>
      validateItemPayload(
        {
          ...item,
          files: [
            base,
            { ...style, layer: "loseta.components" }
          ]
        },
        { style: "nova" }
      ),
    (error: unknown) =>
      error instanceof RegistryValidationError &&
      error.errors.some((line) =>
        line.includes("must use the loseta.style layer")
      )
  );
});

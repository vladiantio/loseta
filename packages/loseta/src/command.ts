import { parseArgs } from "node:util";

export type CommandArgumentType = "boolean" | "string" | "optional-string";

export interface CommandArgument {
  type: CommandArgumentType;
  description: string;
  alias?: string;
  /** Label shown in help for flags that take a value. */
  valueName?: string;
}

export type CommandArguments = Record<string, CommandArgument>;

type ArgumentValue<Definition> = Definition extends { type: "string" }
  ? string
  : Definition extends { type: "optional-string" }
    ? string | true
    : boolean;

export type CommandArgs<Definitions extends CommandArguments> = {
  [Name in keyof Definitions]?: ArgumentValue<Definitions[Name]>;
} & { _: string[] };

export type ParsedCommandArgs<Definitions extends CommandArguments> =
  CommandArgs<Definitions> & { help: boolean };

export interface CommandDefinition<Definitions extends CommandArguments> {
  meta: {
    name: string;
    description: string;
  };
  args: Definitions;
  run(context: { args: CommandArgs<Definitions> }): void | Promise<void>;
}

interface CommandHelp {
  meta: {
    name: string;
    description: string;
  };
  args: CommandArguments;
}

/** Declares a command without introducing a CLI framework dependency. */
export function defineCommand<const Definitions extends CommandArguments>(
  definition: CommandDefinition<Definitions>
): CommandDefinition<Definitions> {
  return definition;
}

function kebabCase(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function camelCase(name: string): string {
  return name.replace(/-([a-z])/g, (_match, letter: string) =>
    letter.toUpperCase()
  );
}

/** Parses one subcommand's arguments while preserving its typed definition. */
export function parseCommandArgs<Definitions extends CommandArguments>(
  definitions: Definitions,
  argv: string[]
): ParsedCommandArgs<Definitions> {
  const options: Record<
    string,
    { type: "boolean" | "string"; short?: string }
  > = { help: { type: "boolean", short: "h" } };
  const optional = new Set<string>();

  for (const [name, definition] of Object.entries(definitions)) {
    options[kebabCase(name)] = {
      type: definition.type === "optional-string" ? "boolean" : definition.type,
      ...(definition.alias ? { short: definition.alias } : {})
    };
    if (definition.type === "optional-string") optional.add(name);
  }

  const { args: normalized, values: optionalValues } = extractOptionalValues(
    argv,
    optional
  );
  const { values, positionals } = parseArgs({
    args: normalized,
    options,
    allowPositionals: true,
    strict: true
  });
  const args: Record<string, unknown> = { _: positionals };
  for (const [name, value] of Object.entries(values)) {
    if (name !== "help") args[camelCase(name)] = value;
  }
  for (const name of optional) {
    if (optionalValues.has(name)) {
      args[name] = optionalValues.get(name);
    } else if (values[kebabCase(name)] === true) {
      args[name] = true;
    }
  }

  return {
    ...args,
    help: values.help === true
  } as ParsedCommandArgs<Definitions>;
}

/**
 * Extracts `--flag=value` for optional-string options before parseArgs runs.
 * parseArgs has no optional-value options; treating the flag as boolean keeps
 * `--diff` from consuming the next argument.
 */
function extractOptionalValues(
  argv: string[],
  optional: Set<string>
): { args: string[]; values: Map<string, string> } {
  const args: string[] = [];
  const values = new Map<string, string>();
  let literal = false;

  for (const arg of argv) {
    if (literal) {
      args.push(arg);
      continue;
    }
    if (arg === "--") {
      literal = true;
      args.push(arg);
      continue;
    }

    const match = /^--([^=]+)=(.*)$/.exec(arg);
    if (!match) {
      args.push(arg);
      continue;
    }
    const name = camelCase(match[1] ?? "");
    if (!optional.has(name)) {
      args.push(arg);
      continue;
    }
    const value = match[2] ?? "";
    if (value.length === 0) {
      throw new Error(`--${match[1]} requires a path after "="`);
    }
    values.set(name, value);
  }

  return { args, values };
}

function formatOption(name: string, definition: CommandArgument): string {
  const alias = definition.alias ? `-${definition.alias}, ` : "    ";
  const value =
    definition.type === "string"
      ? ` <${definition.valueName ?? "value"}>`
      : definition.type === "optional-string"
        ? `[=<${definition.valueName ?? "value"}>]`
        : "";
  return `  ${alias}--${kebabCase(name)}${value}`.padEnd(32) +
    definition.description;
}

export function formatCommandHelp(command: CommandHelp): string {
  return [
    `loseta ${command.meta.name}`,
    "",
    command.meta.description,
    "",
    `Usage: loseta ${command.meta.name} [options]`,
    "",
    "Options:",
    ...Object.entries(command.args).map(([name, definition]) =>
      formatOption(name, definition)
    ),
    formatOption("help", { type: "boolean", description: "Show this help", alias: "h" })
  ].join("\n");
}

export function formatRootHelp(
  commands: readonly CommandHelp[],
  meta: { name: string; version: string; description: string }
): string {
  return [
    `${meta.name} ${meta.version}`,
    "",
    meta.description,
    "",
    "Usage: loseta <command> [options]",
    "",
    "Commands:",
    ...commands.map(
      (command) =>
        `  ${command.meta.name.padEnd(12)}${command.meta.description}`
    ),
    "",
    "Options:",
    "  -h, --help".padEnd(32) + "Show this help",
    "  -v, --version".padEnd(32) + "Show version"
  ].join("\n");
}

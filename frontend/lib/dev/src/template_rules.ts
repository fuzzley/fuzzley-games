import type { ESLint, Rule } from "eslint";

/** An element of a template, as much of angular-eslint's node as these rules read. */
interface TemplateElement {
  /** What is written between its quotes, for each attribute with no binding. */
  readonly attributes: readonly {
    readonly name: string;
    readonly value: string;
  }[];
  /** Each bound attribute or property, its name without `attr.` or brackets. */
  readonly inputs: readonly {
    readonly name: string;
    readonly value: { readonly source?: string | null };
  }[];
}

/**
 * Returns what an attribute of an element says, or undefined where the
 * element has none of that name: its words, or the expression it is bound
 * to, marked apart so that words never match an expression.
 */
function saidBy(element: TemplateElement, name: string): string | undefined {
  const written = element.attributes.find((one) => one.name === name);
  if (written) {
    return `words:${written.value.trim().replace(/\s+/g, " ").toLowerCase()}`;
  }
  const source = element.inputs.find((one) => one.name === name)?.value.source;
  // `title="{{ name() }}"` and `[title]="name()"` bind the same, however
  // either is wrapped.
  return source?.trim()
    ? `bound:${source
        .replace(/^\s*\{\{|\}\}\s*$/g, "")
        .trim()
        .replace(/\s+/g, " ")}`
    : undefined;
}

/**
 * Fails an inline `<svg>` in a template, where an icon is `<fz-icon>`.
 *
 * A drawing that is no icon turns the rule off for its file, in its
 * workspace's own config.
 */
const noInlineSvg: Rule.RuleModule = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      inline:
        'An icon is <fz-icon name="…">, never an inline <svg>. A drawing that is no icon turns this rule off for its file in the workspace\'s eslint.config.js, with its reason.',
    },
  },
  create(context) {
    return {
      'Element[name=":svg:svg"]'(node: Rule.Node) {
        context.report({ node, messageId: "inline" });
      },
    };
  },
};

/**
 * Fails an element whose `title` and `aria-label` say the same, which a
 * screen reader reads as its name and again as its description.
 *
 * It compares words with words and a binding with a binding, so a name
 * written once and bound once passes it.
 */
const noRepeatedName: Rule.RuleModule = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      repeated:
        "This element's title and aria-label say the same, which a screen reader reads twice. Keep the title, which is its tooltip too, or the aria-label alone where no tooltip is wanted.",
    },
  },
  create(context) {
    return {
      Element(node: Rule.Node) {
        // ESLint types every listener's node as JavaScript's, which a
        // template's element is not.
        const element = node as unknown as TemplateElement;
        const title = saidBy(element, "title");
        if (title !== undefined && title === saidBy(element, "aria-label")) {
          context.report({ node, messageId: "repeated" });
        }
      },
    };
  },
};

/** The rules of this library's own that `templates()` holds a template to. */
export const templateRules: ESLint.Plugin = {
  rules: {
    "no-inline-svg": noInlineSvg,
    "no-repeated-name": noRepeatedName,
  },
};

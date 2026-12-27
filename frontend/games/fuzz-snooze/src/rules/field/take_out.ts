/**
 * Takes a thing out of a list that holds it, leaving the rest in their order.
 *
 * A loop that takes things out as it goes walks a copy of the list, or it
 * passes over the one after each.
 */
export function takeOut<T>(things: T[], thing: T): void {
  things.splice(things.indexOf(thing), 1);
}

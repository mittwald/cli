/**
 * Detection of the terminal environment the CLI runs in. Use these functions
 * instead of checking `isTTY` on a stream directly.
 */

/**
 * Whether a stream is attached to a terminal. Takes any object, because not all
 * stream types declare `isTTY` (like the one Ink's `useStdout` returns), and
 * streams that are not attached to a terminal may lack it entirely.
 */
function isTerminal(stream: object): boolean {
  return "isTTY" in stream && stream.isTTY === true;
}

/**
 * Whether output written to the given stream (stdout by default) is shown on an
 * interactive terminal, as opposed to being redirected into a file or piped
 * into another program.
 */
export function isInteractiveOutput(stream: object = process.stdout): boolean {
  return isTerminal(stream);
}

/**
 * Whether input is read from an interactive terminal (stdin by default), so
 * that the user can use interactive programs like a pager.
 */
export function isInteractiveInput(stream: object = process.stdin): boolean {
  return isTerminal(stream);
}

/**
 * Get the width of the terminal, if available.
 *
 * @returns The width of the terminal in characters; undefined if the output is
 *   not an interactive terminal
 */
export function getTerminalWidth(): number | undefined {
  return isInteractiveOutput() ? process.stdout.getWindowSize()[0] : undefined;
}

// Test-only bridge: historical bodies change only their one harness import.
export async function importLocalAgent208(): Promise<any> {
  const helper = await import(new URL("../scripts/test-workspace-layout-208.mjs", import.meta.url).href);
  return helper.importLocalAgent208();
}

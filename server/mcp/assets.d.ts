/** scripts/mcp-bundle.mjs puts a picture in as a data: address. */
declare module '*.png' {
  const address: string
  export default address
}

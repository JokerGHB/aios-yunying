// Keep the plugin entry independent from Harness's internal tool runtime.
// EasyWork supplies registration and execution; the plugin only needs the
// registry-ready definition shape produced by defineTool.
export function defineTool(options) {
  const properties = options.parameters || {}
  const required = Object.entries(properties)
    .filter(([, schema]) => schema && schema.required === true)
    .map(([name]) => name)
  const normalized = Object.fromEntries(Object.entries(properties).map(([name, schema]) => {
    if (!schema || typeof schema !== 'object') return [name, schema]
    const { required: _required, ...rest } = schema
    return [name, rest]
  }))
  const parameters = { type: 'object', properties: normalized }
  if (required.length) parameters.required = required
  return {
    name: options.name,
    description: options.description,
    parameters,
    output: {
      schema: options.output.schema,
      render: options.output.render,
      ...(options.output.presentationMeta ? { presentationMeta: options.output.presentationMeta } : {})
    },
    ...(options.isConcurrencySafe ? { isConcurrencySafe: options.isConcurrencySafe } : {}),
    execute: options.execute
  }
}

import path from 'node:path';

const modulesRoot = path.resolve(import.meta.dirname, '../src/modules');

function violation(file, source) {
  const local = path.relative(modulesRoot, file).split(path.sep);
  const [owner, layer] = local;
  const controller = local.includes('controllers') || file.endsWith('.controller.ts');
  const core = layer === 'domain' || layer === 'application';
  const relative = source.startsWith('./') || source.startsWith('../');
  if (!relative) {
    if (controller && source.startsWith('@prisma/')) return 'Controllers must not access Prisma.';
    if (file.endsWith('.spec.ts') && source === '@jest/globals') return;
    if (core) return 'Core layers only use local domain and application code.';
    if (/^(?:src\/|@\/|#|[\\/])/.test(source)) return 'Use relative paths for internal imports.';
    return;
  }
  const target = path.resolve(path.dirname(file), source);
  const [other, area, ...rest] = path.relative(modulesRoot, target).split(path.sep);
  if (other === '..') {
    if (core) return 'Core layers cannot import shared infrastructure.';
    if (controller && ['database', 'generated'].includes(area))
      return 'Controllers must access persistence through use cases.';
    return;
  }
  if (other !== owner) {
    if (!core && rest.length === 0 && /^public\.js$/.test(area)) return;
    if (file.endsWith('.module.ts') && !core && !rest.length && area === other + '.module.js')
      return;
    return 'Use the other module’s public.js entry point or import its Nest module at composition time.';
  }
  if (core && area !== 'domain' && area !== layer)
    return 'Domain is independent. Application may only use its own domain and application.';
}

export const moduleBoundaries = {
  meta: { type: 'problem', schema: [] },
  create(context) {
    function check(node) {
      if (!node.source) return;
      const source = node.source.value;
      const message =
        typeof source === 'string'
          ? violation(context.filename, source)
          : 'Use a literal import so module boundaries can be checked.';
      if (message) context.report({ node, message });
    }
    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
      TSImportType(node) {
        const literal = node.source ?? node.argument?.literal ?? node.argument;
        if (literal && typeof literal.value === 'string') {
          const message = violation(context.filename, literal.value);
          if (message) context.report({ node, message });
        }
      },
    };
  },
};

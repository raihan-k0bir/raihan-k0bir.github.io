const SCHEME_REGEX = /^[a-z][a-z0-9+.-]*:/i;

export function withBase(path: string): string {
  if (!path || path.startsWith('#') || SCHEME_REGEX.test(path) || path.startsWith('//')) {
    return path;
  }

  const rawBase = import.meta.env.BASE_URL || '/';
  const normalizedBase = rawBase === '/' ? '' : rawBase.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  if (!normalizedBase) {
    return normalizedPath;
  }

  if (normalizedPath === normalizedBase || normalizedPath.startsWith(`${normalizedBase}/`)) {
    return normalizedPath;
  }

  return normalizedPath === '/' ? `${normalizedBase}/` : `${normalizedBase}${normalizedPath}`;
}

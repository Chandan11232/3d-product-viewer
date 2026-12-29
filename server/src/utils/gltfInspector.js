import { ApiError } from './ApiError.js';

const GLB_MAGIC = 'glTF';

/**
 * Validates the *content* of an uploaded file, not just its extension.
 * - .glb  -> checks the 12-byte binary header (magic + version 2)
 * - .gltf -> must be valid JSON, glTF 2.x, and self-contained (no external .bin / textures),
 *            because a single-file upload cannot carry sibling resources.
 */
export function inspectGltf(buffer, format) {
  if (format === 'glb') {
    if (buffer.length < 12 || buffer.toString('ascii', 0, 4) !== GLB_MAGIC) {
      throw ApiError.unprocessable('File is not a valid GLB (missing "glTF" binary header).');
    }
    const version = buffer.readUInt32LE(4);
    if (version !== 2) {
      throw ApiError.unprocessable(`Unsupported GLB version ${version}. Only glTF 2.0 is supported.`);
    }
    return { format };
  }

  let json;
  try {
    json = JSON.parse(buffer.toString('utf8'));
  } catch {
    throw ApiError.unprocessable('File is not a valid .gltf (JSON could not be parsed).');
  }

  if (!String(json?.asset?.version ?? '').startsWith('2')) {
    throw ApiError.unprocessable('Unsupported glTF version. Only glTF 2.0 is supported.');
  }

  const externalRefs = [...(json.buffers ?? []), ...(json.images ?? [])]
    .map((entry) => entry.uri)
    .filter((uri) => uri && !uri.startsWith('data:'));

  if (externalRefs.length > 0) {
    throw ApiError.unprocessable(
      'This .gltf references external files. Upload a self-contained .gltf (embedded buffers) or a .glb instead.',
      { externalRefs },
    );
  }

  return { format };
}

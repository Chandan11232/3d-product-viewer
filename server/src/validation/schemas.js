import { z } from 'zod';
import { ENVIRONMENTS, HEX_COLOR, MAX_HOTSPOTS } from '../constants.js';

const hexColor = z.string().regex(HEX_COLOR, 'must be a 6-digit hex color, e.g. #1a2b3c');
const vec3 = z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]);
const unit = z.number().min(0).max(1);
export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'must be a valid id');

const hotspot = z.object({
  label: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).optional().default(''),
  position: vec3,
});

/** Body of POST /api/settings and PUT /api/settings/:id */
export const settingsBody = z
  .object({
    name: z.string().trim().max(100).optional(),
    backgroundColor: hexColor,
    wireframe: z.boolean(),
    environment: z.enum(ENVIRONMENTS).optional(),
    showEnvironmentBackground: z.boolean().optional(),
    autoRotate: z.boolean().optional(),
    material: z
      .object({ enabled: z.boolean(), color: hexColor, metalness: unit, roughness: unit })
      .optional(),
    camera: z.object({ position: vec3, target: vec3 }).optional(),
    hotspots: z.array(hotspot).max(MAX_HOTSPOTS).optional(),
    modelId: objectId.nullable().optional(),
    modelUrl: z.string().trim().max(2048).nullable().optional(),
  })
  .strict();

/** Query of GET /api/settings */
export const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const idParams = z.object({ id: objectId });

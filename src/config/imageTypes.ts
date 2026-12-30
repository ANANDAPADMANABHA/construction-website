/**
 * Project image types, in the order their sections appear on a project page.
 * The `value`s must match the "Image type" options in public/admin/config.yml.
 */
export const imageTypes = [
  { value: 'Finished exterior', heading: 'Finished exterior', id: 'finished-exterior' },
  { value: 'Finished interior', heading: 'Finished interior', id: 'finished-interior' },
  { value: 'Site progress', heading: 'Construction progress', id: 'construction-progress' },
  { value: '3D exterior', heading: '3D exterior design', id: '3d-exterior' },
  { value: '3D interior', heading: '3D interior design', id: '3d-interior' },
  { value: 'Floor plan', heading: 'Floor plans & drawings', id: 'floor-plans' },
] as const;

/** Images with no type (or an unknown one) are still shown, last. */
const other = { value: '', heading: 'More images', id: 'more-images' };

export function groupImages<T extends { type?: string | null }>(images: T[]) {
  const known = new Set<string>(imageTypes.map((t) => t.value));
  return [
    ...imageTypes.map((t) => ({ ...t, images: images.filter((i) => i.type === t.value) })),
    { ...other, images: images.filter((i) => !known.has(i.type ?? '')) },
  ].filter((g) => g.images.length > 0);
}

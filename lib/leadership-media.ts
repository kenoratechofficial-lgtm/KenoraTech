export const DEFAULT_LEADERSHIP_PORTRAIT = "/leadership/raj-patel.png";

export function leadershipPortraitUrl(imageId: string) {
  return imageId
    ? `/api/leadership-image/${encodeURIComponent(imageId)}`
    : DEFAULT_LEADERSHIP_PORTRAIT;
}

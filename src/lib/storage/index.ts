/**
 * Storage — Barrel exports for all storage utilities
 */

export { StorageClient, getStorageClient } from "./client";
export type { UploadResult, StorageObject } from "./client";

export { uploadRenderedPostAssets, deletePostAssets } from "./post-assets";
export type { RenderedAsset } from "./post-assets";

export {
  uploadFrankPhoto,
  deleteFrankPhoto,
  listFrankPhotos,
} from "./frank-photos";
export type { FrankPhotoUploadResult, ListFrankPhotosFilter } from "./frank-photos";

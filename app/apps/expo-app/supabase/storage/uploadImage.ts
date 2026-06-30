import { supabase } from "../client";
import { Bucket } from "../../storage/types";
import { FileOptions } from "@supabase/storage-js";
import { decode } from "base64-arraybuffer";
import { ImagePickerAsset } from "expo-image-picker";

type UploadImageProps = {
  bucket: Bucket;
  path: string;
  asset: ImagePickerAsset;
  fileOptions?: FileOptions;
};

export async function uploadImage({ bucket, path, asset, fileOptions }: UploadImageProps) {
  const { mimeType, base64 } = asset;

  if (!mimeType) throw new Error("No mime type in asset");
  if (!base64) throw new Error("No base64 in asset");

  const image = decode(base64);

  const response = await supabase.storage.from(bucket).update(path, image, {
    contentType: mimeType,
    upsert: true,
    ...fileOptions,
  });

  if (response.error) throw new Error("Error uploading image");

  if (!response.data?.fullPath) throw new Error("Did not receive full path");

  return response.data;
}

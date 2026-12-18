import type { Ref } from "react";

import { pictureSources } from "../../src/web/picture-sources";
import type { Picture } from "@/src/web/site";

type Props = {
  picture: Picture | null | undefined;
  /** How wide the picture shows, for the browser to pick a size, for example "50vw". */
  sizes?: string;
  /** Loads at once, for a picture at the top of the page. */
  priority?: boolean;
  /** Fills its box, which must be positioned, like Next's `fill`. */
  fill?: boolean;
  className?: string;
  imgRef?: Ref<HTMLImageElement>;
};

/**
 * REQ-072: shows a picture with its phone and tablet pictures and its smaller copies, so each screen
 * loads only what it needs, cropped around the focus point. The alt text always comes from Payload.
 */
export default function SitePicture({ picture, sizes = "100vw", priority = false, fill = false, className, imgRef }: Props) {
  if (!picture) return null;
  const { sources, srcSet, src, objectPosition } = pictureSources(picture);
  return (
    <picture className={fill ? "absolute inset-0 block" : "contents"}>
      {sources.map((source) => (
        <source key={source.media} media={source.media} srcSet={source.srcSet} sizes={sizes} />
      ))}
      <img
        ref={imgRef}
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt={picture.alt}
        width={picture.width || undefined}
        height={picture.height || undefined}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        className={fill ? `absolute inset-0 h-full w-full ${className ?? ""}` : className}
        style={{ objectPosition }}
      />
    </picture>
  );
}
